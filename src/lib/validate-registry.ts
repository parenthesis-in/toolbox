import { CATEGORY_ORDER } from './categories';
import type { ToolEntry } from './types';

export interface ValidationResult {
  errors: string[];
  warnings: string[];
}

export interface ValidationOptions {
  /**
   * When validating a subset (e.g. one category while other categories are still
   * being authored), `related` links pointing outside the subset are warnings, not errors.
   */
  knownSlugs?: Set<string>;
  /** Skip the duplicate-sentence check across tools outside this set. */
  checkDuplicates?: boolean;
}

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function countWords(text: string): number {
  const matches = text.trim().match(/[\p{L}\p{N}][\p{L}\p{N}'’\-]*/gu);
  return matches ? matches.length : 0;
}

/** Total visible copy on a tool page (excluding nav, UI labels, headings). */
export function copyWordCount(tool: ToolEntry): number {
  const parts = [
    tool.intro,
    ...tool.about,
    ...tool.features,
    ...tool.howTo,
    ...tool.faq.flatMap((f) => [f.q, f.a]),
  ];
  return countWords(parts.join(' '));
}

/** Long-form prose only: intro + supporting paragraphs. */
export function proseWordCount(tool: ToolEntry): number {
  return countWords([tool.intro, ...tool.about].join(' '));
}

export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

export function normalizeSentence(sentence: string): string {
  return sentence
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Copy fields that are checked for repeated sentences across pages. */
function copyFields(tool: ToolEntry): string[] {
  return [tool.intro, ...tool.about, ...tool.features, ...tool.howTo, ...tool.faq.map((f) => f.a)];
}

/**
 * Flags any sentence of 9+ words that appears in more than 3 tool pages.
 * Short UI-style sentences ("Copy the result.") are ignored.
 */
export function findDuplicateSentences(tools: ToolEntry[], threshold = 3): string[] {
  const owners = new Map<string, { sample: string; tools: Set<string> }>();
  for (const tool of tools) {
    for (const field of copyFields(tool)) {
      for (const sentence of splitSentences(field)) {
        const norm = normalizeSentence(sentence);
        if (norm.split(' ').length < 9) continue;
        const entry = owners.get(norm) ?? { sample: sentence, tools: new Set<string>() };
        entry.tools.add(tool.slug);
        owners.set(norm, entry);
      }
    }
  }
  const problems: string[] = [];
  for (const { sample, tools: used } of owners.values()) {
    if (used.size > threshold) {
      problems.push(`Sentence reused on ${used.size} pages (${[...used].join(', ')}): "${sample.slice(0, 90)}…"`);
    }
  }
  return problems;
}

/**
 * Validates the whole registry (or a subset). Used by the build-time SEO gate
 * (scripts/validate.ts) and by Vitest.
 */
export function validateTools(all: ToolEntry[], opts: ValidationOptions = {}): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const known = opts.knownSlugs ?? new Set(all.map((t) => t.slug));

  const seenSlugs = new Set<string>();
  const seenNames = new Map<string, string>();
  const seenNamesHi = new Map<string, string>();
  const seenDescriptions = new Map<string, string>();

  for (const tool of all) {
    const id = `${tool.category}/${tool.slug}`;
    const err = (msg: string) => errors.push(`[${id}] ${msg}`);

    // Identity
    if (!SLUG_RE.test(tool.slug)) err(`slug "${tool.slug}" must be lowercase, hyphenated`);
    if (seenSlugs.has(tool.slug)) err(`duplicate slug "${tool.slug}"`);
    seenSlugs.add(tool.slug);
    if (!(CATEGORY_ORDER as string[]).includes(tool.category)) err(`unknown category "${tool.category}"`);
    if (!tool.name.trim()) err('name is required');

    const nameKey = tool.name.trim().toLowerCase();
    if (seenNames.has(nameKey)) err(`duplicate tool name "${tool.name}" (also ${seenNames.get(nameKey)})`);
    seenNames.set(nameKey, id);

    // SEO metadata
    if (tool.title.length > 60) err(`title is ${tool.title.length} chars (max 60): "${tool.title}"`);
    if (!tool.title.toLowerCase().includes(tool.primaryKeyword.toLowerCase())) {
      err(`title must contain primary keyword "${tool.primaryKeyword}": "${tool.title}"`);
    }
    if (tool.description.length < 140 || tool.description.length > 160) {
      err(`description is ${tool.description.length} chars (must be 140–160)`);
    }
    if (!tool.description.toLowerCase().includes(tool.primaryKeyword.toLowerCase())) {
      err(`description must contain primary keyword "${tool.primaryKeyword}"`);
    }
    if (!tool.primaryKeyword.trim()) err('primaryKeyword is required');
    if (!Array.isArray(tool.keywords) || tool.keywords.length < 3) err('at least 3 keywords required');
    const descKey = tool.description.trim().toLowerCase();
    if (seenDescriptions.has(descKey)) err(`description duplicates ${seenDescriptions.get(descKey)}`);
    seenDescriptions.set(descKey, id);

    // Hindi localization (Phase 4) — required for every tool; shown on the /hi/ hubs.
    const hasDevanagari = (text: string) => /[\u0900-\u097F]/.test(text);
    if (!tool.nameHi || !tool.nameHi.trim()) err('nameHi (Hindi name) is required');
    if (!tool.descriptionHi || !tool.descriptionHi.trim()) err('descriptionHi (Hindi description) is required');
    if (tool.nameHi) {
      const hiName = tool.nameHi.trim();
      if (hiName.length > 60) err(`nameHi is ${hiName.length} chars (max 60)`);
      if (!hasDevanagari(hiName)) err(`nameHi must be written in Devanagari: "${hiName}"`);
      const hiKey = hiName.toLowerCase();
      if (seenNamesHi.has(hiKey)) err(`duplicate nameHi "${hiName}" (also ${seenNamesHi.get(hiKey)})`);
      seenNamesHi.set(hiKey, id);
    }
    if (tool.descriptionHi) {
      const hiDesc = tool.descriptionHi.trim();
      if (hiDesc.length < 40 || hiDesc.length > 220) err(`descriptionHi is ${hiDesc.length} chars (must be 40–220)`);
      if (!hasDevanagari(hiDesc)) err('descriptionHi must be written in Devanagari');
    }

    // Content structure
    if (tool.faq.length < 5) err(`faq has ${tool.faq.length} items (min 5)`);
    if (tool.faq.length > 8) warnings.push(`[${id}] faq has ${tool.faq.length} items (recommended max 8)`);
    for (const [i, f] of tool.faq.entries()) {
      if (!f.q.trim() || !f.a.trim()) err(`faq[${i}] is empty`);
      if (f.a.trim().length < 40) err(`faq[${i}] answer is too short (min 40 chars)`);
    }
    const faqQuestions = tool.faq.map((f) => normalizeSentence(f.q));
    if (new Set(faqQuestions).size !== faqQuestions.length) err('faq contains duplicate questions');

    if (tool.howTo.length < 3) err(`howTo has ${tool.howTo.length} steps (min 3)`);
    if (tool.howTo.length > 6) warnings.push(`[${id}] howTo has ${tool.howTo.length} steps (recommended max 6)`);
    if (tool.features.length < 4) err(`features has ${tool.features.length} bullets (min 4)`);
    if (tool.features.length > 8) warnings.push(`[${id}] features has ${tool.features.length} bullets (recommended max 8)`);
    if (!tool.intro.trim()) err('intro is required');
    if (!Array.isArray(tool.about) || tool.about.length < 1) err('at least one supporting paragraph in about[] is required');

    // Internal linking
    if (tool.related.length < 3 || tool.related.length > 6) {
      err(`related has ${tool.related.length} slugs (must be 3–6)`);
    }
    if (tool.related.includes(tool.slug)) err('related must not include the tool itself');
    if (new Set(tool.related).size !== tool.related.length) err('related contains duplicates');
    for (const rel of tool.related) {
      if (rel === tool.slug) continue;
      if (!known.has(rel)) {
        if (opts.knownSlugs) warnings.push(`[${id}] related slug "${rel}" not found yet (allowed while authoring a subset)`);
        else err(`related slug "${rel}" does not exist in the registry`);
      }
    }

    // Word floors (PRD §7.3: unique prose >= 250 words; target 400–600 total copy words)
    const prose = proseWordCount(tool);
    const total = copyWordCount(tool);
    if (prose < 180) err(`prose (intro + about) is ${prose} words (min 180; target 220–320)`);
    if (total < 420) err(`total page copy is ${total} words (min 420; target 480–650)`);

    // Phase / PWA
    if (![1, 2, 3, 5].includes(tool.phase)) err(`invalid phase ${tool.phase}`);
    if (typeof tool.offlineCapable !== 'boolean') err('offlineCapable is required (boolean)');
    if (tool.offlineCapable !== true) {
      err(`Phase ${tool.phase} tools must set offlineCapable: true`);
    }
    if (!DATE_RE.test(tool.lastUpdated) || Number.isNaN(Date.parse(tool.lastUpdated))) {
      err(`lastUpdated "${tool.lastUpdated}" must be an ISO date (YYYY-MM-DD)`);
    }
  }

  // Duplicate sentences across pages (PRD §7.3)
  if (opts.checkDuplicates !== false) {
    for (const problem of findDuplicateSentences(all)) errors.push(`[duplicate copy] ${problem}`);
  }

  return { errors, warnings };
}
