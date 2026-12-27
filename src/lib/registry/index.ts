import { CATEGORY_ORDER } from '../categories';
import type { Category, ToolEntry } from '../types';
import { calculatorExtraTools } from './calculators-extra';
import { calculatorTools } from './calculators';
import { developerDataTools } from './developer-data';
import { developerFormatTools } from './developer-format';
import { generatorTools } from './generators';
import { imageTools } from './image';
import { textExtraTools } from './text-extra';
import { textTools } from './text';

/**
 * Single source of truth for every published tool.
 * Order here is the order shown on /tools/ and in llms.txt.
 * Each module owns one authoring batch; slugs are unique across all modules.
 */
export const tools: ToolEntry[] = [
  ...textTools,
  ...textExtraTools,
  ...developerFormatTools,
  ...developerDataTools,
  ...imageTools,
  ...calculatorTools,
  ...calculatorExtraTools,
  ...generatorTools,
];

export const toolBySlug: Map<string, ToolEntry> = new Map(tools.map((t) => [t.slug, t]));

export function getTool(slug: string): ToolEntry | undefined {
  return toolBySlug.get(slug);
}

export function getToolsByCategory(category: Category): ToolEntry[] {
  return tools.filter((t) => t.category === category && t.phase === 1);
}

export function getPhase1Tools(): ToolEntry[] {
  return tools.filter((t) => t.phase === 1);
}

/** Tools that must be precached by the service worker. */
export function getOfflineTools(): ToolEntry[] {
  return tools.filter((t) => t.offlineCapable);
}

/** Ordered list of categories that have at least one Phase 1 tool. */
export function getActiveCategorySlugs(): Category[] {
  const present = new Set(tools.filter((t) => t.phase === 1).map((t) => t.category));
  return CATEGORY_ORDER.filter((c) => present.has(c));
}
