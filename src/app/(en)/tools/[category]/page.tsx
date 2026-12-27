import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import CategoryHubContent from '@/components/CategoryHubContent';
import { CATEGORIES, getActiveCategories, isCategory } from '@/lib/categories';
import { getToolsByCategory, tools } from '@/lib/registry';
import { categoryMetadata } from '@/lib/seo';

export const dynamicParams = false;

export function generateStaticParams() {
  return getActiveCategories(tools).map((category) => ({ category: category.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }): Promise<Metadata> {
  const { category } = await params;
  if (!isCategory(category)) return {};
  const list = getToolsByCategory(category);
  if (list.length === 0) return {};
  return categoryMetadata(CATEGORIES[category], list);
}

export default async function CategoryHubPage({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  if (!isCategory(category)) notFound();
  const meta = CATEGORIES[category];
  if (getToolsByCategory(meta.slug).length === 0) notFound();
  return <CategoryHubContent meta={meta} locale="en" />;
}
