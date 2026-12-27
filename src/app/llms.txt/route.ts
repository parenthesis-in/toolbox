import { getActiveCategories } from '@/lib/categories';
import { getPhase1Tools, tools } from '@/lib/registry';
import { SITE, absUrl, toolUrl } from '@/lib/site';

export const dynamic = 'force-static';

/**
 * llms.txt — a plain-text index for AI crawlers (PRD §7.8).
 * One line per tool: canonical name, URL and description.
 */
export function GET(): Response {
  const phase1 = getPhase1Tools();
  const lines: string[] = [];

  lines.push('# Toolbox');
  lines.push('');
  lines.push(
    `> ${SITE.name} is a free, privacy-first platform of ${phase1.length} browser-based utilities. Every tool runs entirely on the visitor's device — files and inputs are never uploaded — and the site is installable as a Progressive Web App so all launch tools keep working offline.`,
  );
  lines.push('');
  lines.push('Key facts:');
  lines.push('- No backend, no database, no file uploads; all processing is client-side.');
  lines.push('- No account or sign-up required; all tools are free.');
  lines.push('- Installable PWA: the app shell and all listed tools are precached for offline use.');
  lines.push('- Categories: ' + getActiveCategories(tools).map((c) => c.name).join(', ') + '.');
  lines.push('');

  for (const category of getActiveCategories(tools)) {
    lines.push(`## ${category.name}`);
    lines.push('');
    for (const tool of phase1.filter((t) => t.category === category.slug)) {
      lines.push(`- [${tool.name}](${absUrl(toolUrl(tool.category, tool.slug))}): ${tool.description}`);
    }
    lines.push('');
  }

  lines.push('## Site pages');
  lines.push('');
  lines.push(`- [Home](${absUrl('/')}): ${SITE.tagline}`);
  lines.push(`- [All tools](${absUrl('/tools/')}): Searchable index of every Toolbox tool.`);
  lines.push(`- [About](${absUrl('/about/')}): How Toolbox works and why it is private by architecture.`);
  lines.push(`- [Privacy policy](${absUrl('/privacy/')}): What is (and is not) stored, analytics and service worker caching explained.`);
  lines.push(`- [Offline and install guide](${absUrl('/offline/')}): How to install Toolbox and use it without a connection.`);
  lines.push('');

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
