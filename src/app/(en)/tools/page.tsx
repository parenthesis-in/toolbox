import type { Metadata } from 'next';
import Link from 'next/link';
import BannerAd from '@/components/BannerAd';
import Breadcrumbs from '@/components/Breadcrumbs';
import PersonalTools from '@/components/PersonalTools';
import StructuredData from '@/components/StructuredData';
import ToolsExplorer from '@/components/ToolsExplorer';
import { countByCategory, getActiveCategories } from '@/lib/categories';
import { getPhase1Tools, tools } from '@/lib/registry';
import { breadcrumbSchema, toolsIndexSchema, type Crumb } from '@/lib/seo';
import { absUrl } from '@/lib/site';
import { toSummary } from '@/lib/types';

const phase1 = getPhase1Tools();

export const metadata: Metadata = {
  title: { absolute: `All Tools — ${phase1.length} Free Browser-Based Utilities | Toolbox` },
  description: `Browse all ${phase1.length} free browser-based tools: text, developer, image, PDF, files, converters, calculators, generators and date & time. No uploads, works offline.`,
  alternates: { canonical: absUrl('/tools/') },
};

const crumbs: Crumb[] = [
  { name: 'Home', path: '/' },
  { name: 'Tools', path: '/tools/' },
];

export default function ToolsIndexPage() {
  const counts = countByCategory(phase1);
  const categories = getActiveCategories(tools).map((c) => ({ slug: c.slug, name: c.name, count: counts[c.slug] }));
  const summaries = phase1.map(toSummary);

  return (
    <>
      <StructuredData data={[toolsIndexSchema(phase1), breadcrumbSchema(crumbs)]} />
      <div className="container-page py-6 sm:py-8">
        <Breadcrumbs items={crumbs} />

        <header className="mt-5 max-w-3xl">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">All Tools</h1>
          <p className="mt-3 text-[17px] leading-8 text-slate-600">
            Every Toolbox utility in one place — {phase1.length} free tools that run entirely in your browser. Filter by
            category or search by name, task or file type. Pin the tools you use most and pick up where you left off
            with a recently used list — both stored only in this browser. Nothing you type or open here is uploaded.
          </p>
        </header>

        <div className="mt-8">
          <PersonalTools locale="en" className="mb-8" />
          <ToolsExplorer tools={summaries} categories={categories} />
        </div>

        {/* Leaderboard banner — below the tool grid */}
        <BannerAd className="mt-12" />

        <p className="mt-8 text-sm text-slate-500">
          All nine categories are live — text, developer, image, PDF, calculators, converters, generators, files, and date
          &amp; time. New here? Start with the{' '}
          <Link href="/offline/" className="link">
            offline &amp; install guide
          </Link>{' '}
          or read{' '}
          <Link href="/about/" className="link">
            how Toolbox works
          </Link>
          .
        </p>
      </div>
    </>
  );
}
