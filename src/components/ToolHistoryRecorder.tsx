'use client';

import { useEffect } from 'react';
import { addToolToHistory } from '@/lib/personal-tools';

/**
 * Records "Recently used" history on-device. Listens for the existing
 * `toolbox:tool-used` window event (dispatched by trackToolUsed → trackEvent when a
 * tool produces a result — debounced per tool, carries only the tool slug) and stores
 * the last 20 slugs in localStorage. Nothing leaves the browser.
 */
export default function ToolHistoryRecorder() {
  useEffect(() => {
    const onToolUsed = (event: Event) => {
      const detail = (event as CustomEvent<{ tool?: unknown } | undefined>).detail;
      if (detail && typeof detail.tool === 'string') addToolToHistory(detail.tool);
    };
    window.addEventListener('toolbox:tool-used', onToolUsed);
    return () => window.removeEventListener('toolbox:tool-used', onToolUsed);
  }, []);
  return null;
}
