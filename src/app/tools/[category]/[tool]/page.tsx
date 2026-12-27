import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ToolLayout from '@/components/ToolLayout';
import { getPublishedTools, getTool, isPublishedTool } from '@/lib/registry';
import { toolMetadata } from '@/lib/seo';

export const dynamicParams = false;

export function generateStaticParams() {
  return getPublishedTools().map((tool) => ({ category: tool.category, tool: tool.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string; tool: string }>;
}): Promise<Metadata> {
  const { category, tool: slug } = await params;
  const tool = getTool(slug);
  if (!tool || tool.category !== category || !isPublishedTool(tool)) return {};
  return toolMetadata(tool);
}

export default async function ToolPage({ params }: { params: Promise<{ category: string; tool: string }> }) {
  const { category, tool: slug } = await params;
  const tool = getTool(slug);
  if (!tool || tool.category !== category || !isPublishedTool(tool)) notFound();
  return <ToolLayout tool={tool} />;
}
