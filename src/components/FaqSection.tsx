import type { FaqItem } from '@/lib/types';

/**
 * FAQ accordion rendered as native <details> elements — no JavaScript needed and
 * the answers are always present in the static HTML for crawlers.
 */
export default function FaqSection({ items, heading = 'Frequently asked questions', id = 'faq' }: { items: FaqItem[]; heading?: string; id?: string }) {
  if (items.length === 0) return null;
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="mt-10">
      <h2 id={`${id}-heading`} className="text-[22px] font-bold tracking-tight text-slate-900">
        {heading}
      </h2>
      <div className="mt-4 divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
        {items.map((item) => (
          <details key={item.q} className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-left text-[15px] font-semibold text-slate-900 transition-colors hover:bg-slate-50 focus-visible:bg-slate-50">
              <span>{item.q}</span>
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 group-open:rotate-45"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M12 5v14M5 12h14" />
              </svg>
            </summary>
            <div className="px-5 pb-5 text-[15px] leading-7 text-slate-600">{item.a}</div>
          </details>
        ))}
      </div>
    </section>
  );
}
