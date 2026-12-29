'use client';

import { useEffect, useState } from 'react';
import { withBase } from './site';
import type { ToolSummary } from './types';

/**
 * Lazy client-side loader for /search-index.json (the slim registry index that the
 * header search already uses and the service worker precaches). Pinned tools and
 * tool history store only slugs, so the sections on the homepage and /tools/ resolve
 * them to names, descriptions, categories and Hindi names through this shared cache.
 */
let cached: ToolSummary[] | null = null;
let inflight: Promise<ToolSummary[]> | null = null;

export function loadToolIndex(): Promise<ToolSummary[]> {
  if (cached) return Promise.resolve(cached);
  if (!inflight) {
    inflight = fetch(withBase('/search-index.json'))
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json() as Promise<ToolSummary[]>;
      })
      .then((data) => {
        if (!Array.isArray(data)) throw new Error('Unexpected search index');
        cached = data;
        inflight = null;
        return data;
      })
      .catch((error) => {
        inflight = null;
        throw error;
      });
  }
  return inflight;
}

/** Returns the tool summaries once loaded, or null while loading / if the index is unavailable. */
export function useToolIndex(): ToolSummary[] | null {
  const [tools, setTools] = useState<ToolSummary[] | null>(() => cached);
  useEffect(() => {
    if (cached) {
      setTools(cached);
      return;
    }
    let cancelled = false;
    loadToolIndex()
      .then((data) => {
        if (!cancelled) setTools(data);
      })
      .catch(() => {
        /* index unavailable — personal sections stay hidden */
      });
    return () => {
      cancelled = true;
    };
  }, []);
  return tools;
}
