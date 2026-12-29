'use client';

import { useSyncExternalStore } from 'react';
import {
  EMPTY_HISTORY,
  EMPTY_PINNED,
  getHistorySnapshot,
  getPinnedSnapshot,
  subscribePersonalTools,
  type ToolHistoryEntry,
} from './personal-tools';

/**
 * Reactive, SSR-safe views of the on-device pinned tools and tool history.
 * Server/static HTML renders the empty state (no pins, no history); the real
 * localStorage values are read after hydration and kept in sync across tabs.
 */
export function usePinnedTools(): string[] {
  return useSyncExternalStore(subscribePersonalTools, getPinnedSnapshot, () => EMPTY_PINNED);
}

export function useToolHistory(): ToolHistoryEntry[] {
  return useSyncExternalStore(subscribePersonalTools, getHistorySnapshot, () => EMPTY_HISTORY);
}
