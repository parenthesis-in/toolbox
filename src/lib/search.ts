import type { ToolSummary } from './types';

/** Lowercase, strip accents and punctuation so "Base64", "base-64" and "base 64" match. */
export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenScore(tool: ToolSummary, token: string): number {
  const name = normalizeText(tool.name);
  const category = tool.category.toLowerCase();
  const keywords = tool.keywords.map(normalizeText);
  const description = normalizeText(tool.description);

  if (name === token) return 140;
  if (name.startsWith(token)) return 110;
  if (name.split(' ').some((w) => w.startsWith(token))) return 90;
  if (name.includes(token)) return 70;
  if (keywords.some((k) => k === token)) return 65;
  if (keywords.some((k) => k.startsWith(token))) return 55;
  if (keywords.some((k) => k.includes(token))) return 45;
  if (category.startsWith(token) || token.startsWith(category.replace(/s$/, ''))) return 35;
  if (description.includes(token)) return 20;
  return 0;
}

/**
 * Relevance score of a tool for a query. Every whitespace-separated token must
 * match somewhere (AND semantics); a full-phrase match in the name adds a bonus.
 */
export function scoreTool(tool: ToolSummary, query: string): number {
  const q = normalizeText(query);
  if (!q) return 0;
  const tokens = q.split(' ').filter(Boolean);
  let score = 0;
  for (const token of tokens) {
    const s = tokenScore(tool, token);
    if (s === 0) return 0;
    score += s;
  }
  if (normalizeText(tool.name).includes(q)) score += 50;
  return score;
}

/**
 * Rank tools for a search query. Empty queries return `limit` tools in registry
 * order (useful as default suggestions); pass limit 0 for no results.
 */
export function searchTools(tools: ToolSummary[], query: string, limit = 8): ToolSummary[] {
  if (!query.trim()) return limit > 0 ? tools.slice(0, limit) : [];
  return tools
    .map((tool, index) => ({ tool, index, score: scoreTool(tool, query) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit)
    .map((entry) => entry.tool);
}
