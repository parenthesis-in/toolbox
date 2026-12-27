import { CATEGORY_ORDER } from '../categories';
import type { Category, ToolEntry } from '../types';
import { calculatorExtraTools } from './calculators-extra';
import { calculatorP2Tools } from './calculators-p2';
import { calculatorTools } from './calculators';
import { converterExtraTools } from './converters-extra';
import { converterTools } from './converters';
import { developerDataTools } from './developer-data';
import { developerFormatTools } from './developer-format';
import { developerP2Tools } from './developer-p2';
import { generatorTools } from './generators';
import { imageP2Tools } from './image-p2';
import { imageTools } from './image';
import { pdfExtraTools } from './pdf-extra';
import { pdfTools } from './pdf';
import { textExtraTools } from './text-extra';
import { textP2Tools } from './text-p2';
import { textTools } from './text';

/**
 * Single source of truth for every published tool.
 * Order here is the order shown on /tools/ and in llms.txt (grouped by category).
 * Each module owns one authoring batch; slugs are unique across all modules.
 *
 * Phase 1: 40 tools. Phase 2 adds 32 tools (converters 8, calculators 6, image 4, PDF 5, text 4, developer 5).
 */
export const tools: ToolEntry[] = [
  ...textTools,
  ...textExtraTools,
  ...textP2Tools,
  ...developerFormatTools,
  ...developerDataTools,
  ...developerP2Tools,
  ...imageTools,
  ...imageP2Tools,
  ...pdfTools,
  ...pdfExtraTools,
  ...calculatorTools,
  ...calculatorExtraTools,
  ...calculatorP2Tools,
  ...converterTools,
  ...converterExtraTools,
  ...generatorTools,
];

export const toolBySlug: Map<string, ToolEntry> = new Map(tools.map((t) => [t.slug, t]));

export function getTool(slug: string): ToolEntry | undefined {
  return toolBySlug.get(slug);
}

/** Phases that have public pages today (Phase 1 and Phase 2). */
export function isPublishedTool(tool: ToolEntry): boolean {
  return tool.phase === 1 || tool.phase === 2;
}

export function getToolsByCategory(category: Category): ToolEntry[] {
  return tools.filter((t) => t.category === category && isPublishedTool(t));
}

/** Phase 1 + Phase 2 tools — every tool that should have a public page today. */
export function getPublishedTools(): ToolEntry[] {
  return tools.filter(isPublishedTool);
}

/** @deprecated Use getPublishedTools(); kept so existing imports keep working. */
export const getPhase1Tools = getPublishedTools;

/** Tools that must be precached by the service worker. */
export function getOfflineTools(): ToolEntry[] {
  return tools.filter((t) => t.offlineCapable);
}

/** Ordered list of categories that have at least one published tool. */
export function getActiveCategorySlugs(): Category[] {
  const present = new Set(getPublishedTools().map((t) => t.category));
  return CATEGORY_ORDER.filter((c) => present.has(c));
}
