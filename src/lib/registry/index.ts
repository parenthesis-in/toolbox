import { CATEGORY_ORDER } from '../categories';
import type { Category, ToolEntry } from '../types';
import { calculatorExtraTools } from './calculators-extra';
import { calculatorP2Tools } from './calculators-p2';
import { calculatorTools } from './calculators';
import { converterExtraTools } from './converters-extra';
import { converterP3Tools } from './converters-p3';
import { converterTools } from './converters';
import { dateTimeExtraTools } from './date-time-extra';
import { dateTimeTools } from './date-time';
import { developerCssTools } from './developer-css';
import { developerDataTools } from './developer-data';
import { developerFormatTools } from './developer-format';
import { developerFormatterTools } from './developer-formatters';
import { developerP2Tools } from './developer-p2';
import { developerP5Tools } from './developer-p5';
import { fileLookupTools } from './files-lookups';
import { fileViewerTools } from './files-viewers';
import { generatorP3Tools } from './generators-p3';
import { generatorTools } from './generators';
import { imageP2Tools } from './image-p2';
import { imageTools } from './image';
import { pdfExtraTools } from './pdf-extra';
import { pdfP3Tools } from './pdf-p3';
import { pdfTools } from './pdf';
import { textExtraTools } from './text-extra';
import { textP2Tools } from './text-p2';
import { textTools } from './text';

/**
 * Single source of truth for every published tool.
 * Order here is the order shown on /tools/ and in llms.txt (grouped by category, PRD order).
 * Each module owns one authoring batch; slugs are unique across all modules.
 *
 * Phase 1: 40 tools · Phase 2: 32 tools · Phase 3: 32 tools · Phase 5: 8 developer tools → 112 tools across 9 categories.
 */
export const tools: ToolEntry[] = [
  ...textTools,
  ...textExtraTools,
  ...textP2Tools,
  ...developerFormatTools,
  ...developerDataTools,
  ...developerP2Tools,
  ...developerCssTools,
  ...developerFormatterTools,
  ...developerP5Tools,
  ...imageTools,
  ...imageP2Tools,
  ...pdfTools,
  ...pdfExtraTools,
  ...pdfP3Tools,
  ...calculatorTools,
  ...calculatorExtraTools,
  ...calculatorP2Tools,
  ...converterTools,
  ...converterExtraTools,
  ...converterP3Tools,
  ...generatorTools,
  ...generatorP3Tools,
  ...fileLookupTools,
  ...fileViewerTools,
  ...dateTimeTools,
  ...dateTimeExtraTools,
];

export const toolBySlug: Map<string, ToolEntry> = new Map(tools.map((t) => [t.slug, t]));

export function getTool(slug: string): ToolEntry | undefined {
  return toolBySlug.get(slug);
}

/** Phases that have public pages today (Phase 1, 2, 3 and the Phase 5 developer expansion). */
export function isPublishedTool(tool: ToolEntry): boolean {
  return tool.phase === 1 || tool.phase === 2 || tool.phase === 3 || tool.phase === 5;
}

export function getToolsByCategory(category: Category): ToolEntry[] {
  return tools.filter((t) => t.category === category && isPublishedTool(t));
}

/** Every tool that should have a public page today. */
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
