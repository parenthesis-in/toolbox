import type { Metadata } from 'next';
import HomeContent from '@/components/HomeContent';
import { getDictionary, languageAlternates } from '@/lib/i18n';
import { absUrl } from '@/lib/site';

const d = getDictionary('en');
const alternates = languageAlternates('/');

export const metadata: Metadata = {
  title: { absolute: d.home.metaTitle },
  description: d.home.metaDescription,
  alternates: {
    canonical: absUrl('/'),
    ...(alternates
      ? {
          languages: {
            en: absUrl(alternates.en),
            hi: absUrl(alternates.hi),
            'x-default': absUrl(alternates['x-default']),
          },
        }
      : {}),
  },
};

export default function HomePage() {
  return <HomeContent locale="en" />;
}
