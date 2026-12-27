import type { ToolEntry } from '@/lib/types';
import ToolCard from './ToolCard';

/** Curated internal links between tools (anchor text = tool name). */
export default function RelatedTools({ tools }: { tools: ToolEntry[] }) {
  if (tools.length === 0) return null;
  return (
    <section aria-labelledby="related-heading">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Keep going</p>
          <h2 id="related-heading" className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Related tools
          </h2>
        </div>
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tools.map((tool) => (
          <ToolCard key={tool.slug} tool={tool} />
        ))}
      </div>
    </section>
  );
}
