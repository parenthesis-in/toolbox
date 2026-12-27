import type { Metadata, Viewport } from 'next';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import InstallPrompt from '@/components/InstallPrompt';
import OfflineIndicator from '@/components/OfflineIndicator';
import ServiceWorkerManager from '@/components/ServiceWorkerManager';
import { HOME_TITLE } from '@/lib/seo';
import { SITE } from '@/lib/site';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: HOME_TITLE,
    template: '%s | Toolbox',
  },
  description: SITE.description,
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
  manifest: '/manifest.webmanifest',
  alternates: { canonical: '/' },
  robots: {
    index: true,
    follow: true,
    'max-image-preview': 'large',
    'max-snippet': -1,
    'max-video-preview': -1,
  },
  icons: {
    icon: [
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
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
    locale: 'en',
    url: '/',
    title: HOME_TITLE,
    description: SITE.description,
    images: [{ url: '/og/default.png', width: 1200, height: 630, alt: 'Toolbox — free privacy-first online tools' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: HOME_TITLE,
    description: SITE.description,
    images: ['/og/default.png'],
  },
};

export const viewport: Viewport = {
  themeColor: SITE.themeColor,
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  colorScheme: 'light',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full">
      <body className="flex min-h-full flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-xl focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-brand-700 focus:shadow-lift"
        >
          Skip to content
        </a>
        <Header />
        <OfflineIndicator />
        <main id="main-content" className="flex-1">
          {children}
        </main>
        <Footer />
        <InstallPrompt />
        <ServiceWorkerManager />
      </body>
    </html>
  );
}
