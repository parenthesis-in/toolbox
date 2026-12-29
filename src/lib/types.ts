/** Shared domain types. Keep this file dependency-free — it is imported everywhere. */

export type Category =
  | 'text'
  | 'developer'
  | 'image'
  | 'pdf'
  | 'calculators'
  | 'converters'
  | 'generators'
  | 'files'
  | 'date-time';

export type Phase = 1 | 2 | 3 | 5;

export interface FaqItem {
  q: string;
  a: string;
}

/**
 * A single tool declaration. Every surface of the site (routing, sitemap, search,
 * structured data, related links, PWA precache) is derived from these entries.
 */
export interface ToolEntry {
  /** URL segment, stable forever. */
  slug: string;
  /** Display name / H1. Contains the primary keyword. */
  name: string;
  category: Category;
  /** SEO title (resolved through buildToolTitle, must be <= 60 chars). */
  title: string;
  /** Meta description, 140–160 chars, must contain the primary keyword. */
  description: string;
  /** Hindi display name for the /hi/ category hubs and Hindi navigation (Phase 4). */
  nameHi?: string;
  /** Hindi one-to-two sentence description shown on the /hi/ category hubs (Phase 4). */
  descriptionHi?: string;
  keywords: string[];
  primaryKeyword: string;
  /** 2–3 sentence opening paragraph shown above the tool UI. */
  intro: string;
  /** 2–4 paragraphs of unique supporting prose (what it does, how it works, use cases). */
  about: string[];
  /** 4–8 feature bullets. */
  features: string[];
  /** 3–6 numbered how-to steps. */
  howTo: string[];
  /** 5–8 unique Q&As. */
  faq: FaqItem[];
  /** 3–6 slugs of other tools (must exist in the registry). */
  related: string[];
  fileSupport?: string[];
  maxFileSizeMB?: number;
  needsWorker?: boolean;
  needsWasm?: boolean;
  phase: Phase;
  /** Drives service-worker precaching. Must be true for every Phase 1 tool. */
  offlineCapable: boolean;
  /** ISO date (YYYY-MM-DD). */
  lastUpdated: string;
}

/** Slim projection sent to client components (search, cards). */
export interface ToolSummary {
  slug: string;
  name: string;
  category: Category;
  description: string;
  nameHi?: string;
  descriptionHi?: string;
  keywords: string[];
  phase: Phase;
}

export function toSummary(t: ToolEntry): ToolSummary {
  return {
    slug: t.slug,
    name: t.name,
    category: t.category,
    description: t.description,
    ...(t.nameHi ? { nameHi: t.nameHi } : {}),
    ...(t.descriptionHi ? { descriptionHi: t.descriptionHi } : {}),
    keywords: t.keywords,
    phase: t.phase,
  };
}
