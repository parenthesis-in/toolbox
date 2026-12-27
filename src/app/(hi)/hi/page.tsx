import type { Metadata } from 'next';
import HomeContent from '@/components/HomeContent';
import { getDictionary, languageAlternates } from '@/lib/i18n';
import { absUrl } from '@/lib/site';

const d = getDictionary('hi');
const alternates = languageAlternates('/');

export const metadata: Metadata = {
  title: { absolute: d.home.metaTitle },
  description: d.home.metaDescription,
  alternates: {
    canonical: absUrl('/hi/'),
    languages: {
      en: absUrl(alternates?.en ?? '/'),
      hi: absUrl(alternates?.hi ?? '/hi/'),
      'x-default': absUrl(alternates?.['x-default'] ?? '/'),
    },
  },
};

export default function HindiHomePage() {
  return <HomeContent locale="hi" />;
}
