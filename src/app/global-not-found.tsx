import type { Metadata } from 'next';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import NotFoundContent from '@/components/NotFoundContent';
import './globals.css';

export const metadata: Metadata = {
  title: 'Page not found (404) | Toolbox',
  description: 'This page could not be found. Browse the Toolbox tool index instead.',
  robots: { index: false, follow: true },
};

/**
 * Global 404 document (exported as 404.html). Required because the app has two root
 * layouts — (en) and (hi) — so there is no single root layout to wrap a root not-found.
 */
export default function GlobalNotFound() {
  return (
    <html lang="en" className="h-full">
      <body className="flex min-h-full flex-col">
        <Header locale="en" />
        <main id="main-content" className="flex-1">
          <NotFoundContent />
        </main>
        <Footer locale="en" />
      </body>
    </html>
  );
}
