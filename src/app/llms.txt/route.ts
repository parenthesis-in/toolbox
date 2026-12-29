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
  lines.push('- Share target and file handlers: the installed app can receive images, PDFs, JSON, XML, CSV, Markdown and text from the OS share menu or "Open with"; shared files stay on the device.');
  lines.push('- Languages: English (all pages) and Hindi (/hi/ homepage, category hubs, about, privacy, terms and offline guide; tool interfaces are in English).');
  lines.push('- Optional one-time Toolbox Pro licence removes the single house banner; every tool stays free.');
  lines.push('- Personal tools: visitors can pin favourite tools (up to 12) and get a "Recently used" history (last 20 tools); both live only in the browser\'s localStorage — no account or server.');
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
  lines.push(`- [Toolbox Pro](${absUrl('/pro/')}): Optional one-time licence that removes the house banner.`);
  lines.push(`- [Hindi home](${absUrl('/hi/')}): Toolbox का हिन्दी संस्करण — श्रेणी हब और गाइड।`);
  for (const category of getActiveCategories(tools)) {
    lines.push(`- [${category.nameHi ?? category.name}](${absUrl(`/hi/tools/${category.slug}/`)}): हिन्दी श्रेणी पेज।`);
  }
  lines.push(`- [Hindi about](${absUrl('/hi/about/')}): टूलबॉक्स कैसे काम करता है।`);
  lines.push(`- [Hindi privacy policy](${absUrl('/hi/privacy/')}): प्राइवेसी नीति।`);
  lines.push('');

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
