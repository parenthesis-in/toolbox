'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { getDictionary, localeFromPath } from '@/lib/i18n';
import { usePwaState } from '@/lib/use-pwa';
import {
  dismissInstall,
  dismissIosHint,
  initPwa,
  markInstallPromptShown,
  promptInstall,
} from '@/lib/pwa';

const TOOL_PATH_RE = /^\/tools\/[^/]+\/[^/]+\/?$/;

function isToolPath(pathname: string): boolean {
  return TOOL_PATH_RE.test(pathname);
}

function ShareIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3v12" />
      <path d="m8 7 4-4 4 4" />
      <path d="M8 10H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-2" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3v12" />
      <path d="m7 11 5 5 5-5" />
      <path d="M5 21h14" />
    </svg>
  );
}

/**
 * Install UX (PRD §11.5).
 *  - Never renders on first paint; appears on a short delay on the homepage.
 *  - On tool pages it appears once, after the first successful tool use.
 *  - One-time iOS Safari Share-sheet hint when no native prompt exists.
 *  - Hidden entirely when already installed / running standalone.
 *  - Strings follow the page language (/hi/ pages get Hindi prompts — Phase 4).
 */
export default function InstallPrompt() {
  const pathname = usePathname() || '/';
  const pwa = usePwaState();
  const [visible, setVisible] = useState<'native' | 'ios' | null>(null);
  const toolUsedRef = useRef(false);
  const d = getDictionary(localeFromPath(pathname));

  const onHome = pathname === '/' || pathname === '/hi/' || pathname === '/hi';
  const onTool = isToolPath(pathname);
  const eligibleNative = pwa.canInstall && !pwa.dismissed && !pwa.isStandalone && !pwa.installed;
  const eligibleIos = pwa.isIos && !pwa.iosHintDismissed && !pwa.isStandalone && !pwa.installed;

  // Initialise the prompt store as early as possible.
  useEffect(() => {
    initPwa();
  }, []);

  // Decide when the banner may appear for the current page.
  useEffect(() => {
    setVisible(null);
    if (!onHome && !onTool) return;
    if (!eligibleNative && !eligibleIos) return;

    let timer: number | undefined;
    const reveal = () => {
      setVisible(eligibleNative ? 'native' : 'ios');
      markInstallPromptShown(onHome ? 'home' : 'tool');
    };

    if (onHome) {
      // Subtle delay: never on first paint, never blocking the hero.
      timer = window.setTimeout(reveal, eligibleNative ? 3500 : 4500);
    } else {
      // Tool page: only once the visitor has successfully used the tool.
      const onUsed = () => {
        if (toolUsedRef.current) return;
        toolUsedRef.current = true;
        reveal();
      };
      window.addEventListener('toolbox:tool-used', onUsed);
      return () => window.removeEventListener('toolbox:tool-used', onUsed);
    }
    return () => {
      if (timer) window.clearTimeout(timer);
    };
  }, [pathname, onHome, onTool, eligibleNative, eligibleIos]);

  // Hide immediately if the state becomes ineligible after showing.
  useEffect(() => {
    if (visible === 'native' && !eligibleNative) setVisible(null);
    if (visible === 'ios' && !eligibleIos) setVisible(null);
  }, [visible, eligibleNative, eligibleIos]);

  // Reset the per-page "already revealed" marker when navigating between tools.
  useEffect(() => {
    toolUsedRef.current = false;
  }, [pathname]);

  if (!visible) return null;

  return (
    <div className="safe-bottom pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex justify-center px-4">
      <section
        aria-label={d.install.promptAria}
        className="pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-lift animate-slide-up"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white" aria-hidden="true">
          {visible === 'native' ? <DownloadIcon /> : <ShareIcon />}
        </span>
        {visible === 'native' ? (
          <>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900">{d.install.promptTitle}</p>
              <p className="mt-0.5 text-sm text-slate-600">{d.install.promptBody}</p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1.5">
              <button type="button" className="btn btn-primary btn-sm" onClick={() => void promptInstall()}>
                {d.install.installBtn}
              </button>
              <button
                type="button"
                className="rounded px-1.5 py-0.5 text-xs font-medium text-slate-500 hover:text-slate-800"
                onClick={() => {
                  setVisible(null);
                  dismissInstall();
                }}
              >
                {d.install.notNow}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900">{d.install.iosTitle}</p>
              <p className="mt-0.5 text-sm text-slate-600">
                {d.install.iosBeforeShare}
                <span className="inline-flex translate-y-0.5 items-center text-slate-800" aria-label={d.install.iosShareLabel}>
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 3v12" />
                    <path d="m8 7 4-4 4 4" />
                    <path d="M8 10H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-2" />
                  </svg>
                </span>{' '}
                <span className="font-medium text-slate-800">{d.install.iosShareLabel}</span>
                {d.install.iosBetween}
                <span className="font-medium text-slate-800">{d.install.iosAddLabel}</span>
                {d.install.iosAfter}
              </p>
            </div>
            <button
              type="button"
              aria-label={d.install.dismissIos}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
              onClick={() => {
                setVisible(null);
                dismissIosHint();
              }}
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </>
        )}
      </section>
    </div>
  );
}
