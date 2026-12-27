import type { Metadata, Viewport } from 'next';
import RootDocument from '@/components/RootDocument';
import { getDictionary } from '@/lib/i18n';
import { SITE, absUrl, withBase } from '@/lib/site';
import '../globals.css';

const d = getDictionary('en');

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: d.home.metaTitle,
    template: '%s | Toolbox',
  },
  description: d.home.metaDescription,
  applicationName: SITE.name,
  keywords: [
    'free online tools',
    'browser tools',
    'privacy tools',
    'no upload tools',
    'offline tools',
    'PWA tools',
    'json formatter',
    'word counter',
    'image compressor',
    'gst calculator',
    'emi calculator',
  ],
  authors: [{ name: 'Toolbox', url: SITE.url }],
  creator: 'Toolbox',
  publisher: 'Toolbox',
  category: 'utilities',
  alternates: {
    canonical: absUrl('/'),
    languages: { en: absUrl('/'), hi: absUrl('/hi/'), 'x-default': absUrl('/') },
  },
  robots: {
    index: true,
    follow: true,
    'max-image-preview': 'large',
    'max-snippet': -1,
    'max-video-preview': -1,
  },
  // Icons stay origin-relative (only the deployment sub-path is added): the browser loads
  // them from whatever host serves the page — production domain, preview or localhost.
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
    locale: 'en_US',
    url: '/',
    title: d.home.metaTitle,
    description: d.home.metaDescription,
    images: [{ url: absUrl('/og/default.png'), width: 1200, height: 630, alt: 'Toolbox — free privacy-first online tools' }],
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

export default function EnglishRootLayout({ children }: { children: React.ReactNode }) {
  return <RootDocument locale="en">{children}</RootDocument>;
}
