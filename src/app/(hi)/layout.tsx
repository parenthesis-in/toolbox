import type { Metadata, Viewport } from 'next';
import RootDocument from '@/components/RootDocument';
import { getDictionary } from '@/lib/i18n';
import { SITE, absUrl, withBase } from '@/lib/site';
import '../globals.css';

const d = getDictionary('hi');

/**
 * Second root layout for the Hindi core pages (/hi/, /hi/tools/<category>/, /hi/about/,
 * /hi/privacy/, /hi/terms/, /hi/offline/). Rendering <html lang="hi"> needs a separate
 * root layout, which is why the English routes live in the (en) route group.
 */
export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: d.home.metaTitle,
    template: '%s | Toolbox',
  },
  description: d.home.metaDescription,
  applicationName: SITE.name,
  keywords: [
    'मुफ़्त ऑनलाइन टूल्स',
    'ब्राउज़र टूल्स',
    'प्राइवेसी टूल्स',
    'बिना अपलोड टूल्स',
    'ऑफ़लाइन टूल्स',
    'PWA टूल्स',
    'टूलबॉक्स',
  ],
  authors: [{ name: 'Toolbox', url: SITE.url }],
  creator: 'Toolbox',
  publisher: 'Toolbox',
  category: 'utilities',
  alternates: {
    canonical: absUrl('/hi/'),
    languages: { en: absUrl('/'), hi: absUrl('/hi/'), 'x-default': absUrl('/') },
  },
  robots: {
    index: true,
    follow: true,
    'max-image-preview': 'large',
    'max-snippet': -1,
    'max-video-preview': -1,
  },
  icons: {
    icon: [
      { url: withBase('/icons/icon-192.png'), sizes: '192x192', type: 'image/png' },
      { url: withBase('/icons/icon-512.png'), sizes: '512x512', type: 'image/png' },
      { url: withBase('/favicon.svg'), type: 'image/svg+xml' },
    ],
    apple: [{ url: withBase('/icons/apple-touch-icon.png'), sizes: '180x180', type: 'image/png' }],
  },
  appleWebApp: {
    capable: true,
    title: 'Toolbox',
    statusBarStyle: 'black-translucent',
  },
  formatDetection: { telephone: false, email: false, address: false },
  openGraph: {
    type: 'website',
    siteName: SITE.name,
    locale: 'hi_IN',
    url: absUrl('/hi/'),
    title: d.home.metaTitle,
    description: d.home.metaDescription,
    images: [{ url: absUrl('/og/default.png'), width: 1200, height: 630, alt: 'Toolbox — मुफ़्त प्राइवेसी-फ़र्स्ट ऑनलाइन टूल्स' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: d.home.metaTitle,
    description: d.home.metaDescription,
    images: [absUrl('/og/default.png')],
  },
};

export const viewport: Viewport = {
  themeColor: SITE.themeColor,
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  colorScheme: 'light',
};

export default function HindiRootLayout({ children }: { children: React.ReactNode }) {
  return <RootDocument locale="hi">{children}</RootDocument>;
}
