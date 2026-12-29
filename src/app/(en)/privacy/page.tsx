import type { Metadata } from 'next';
import Link from 'next/link';
import BannerAd from '@/components/BannerAd';
import StructuredData from '@/components/StructuredData';
import { breadcrumbSchema, pageAlternates } from '@/lib/seo';
import { absUrl } from '@/lib/site';

export const metadata: Metadata = {
  title: { absolute: 'Privacy Policy — No Uploads, No Tracking of Your Files | Toolbox' },
  description:
    'Toolbox privacy policy: your files and inputs never leave your browser. What is stored locally, which analytics are used (Google Analytics 4 only when configured) and how offline caching works.',
  alternates: pageAlternates('/privacy/'),
};

const crumbs = [
  { name: 'Home', path: '/' },
  { name: 'Privacy', path: '/privacy/' },
];

const LAST_UPDATED = '29 December 2026';

const LOCAL_STORAGE_KEYS: Array<[string, string]> = [
  ['toolbox:install-dismissed', 'localStorage — remembers that you closed the install banner so it is not shown again.'],
  ['toolbox:ios-hint-dismissed', 'localStorage — remembers that you dismissed the iOS “Add to Home Screen” hint.'],
  ['toolbox:offline-ready-toast', 'sessionStorage — prevents the “ready to work offline” toast from repeating in the same tab session.'],
  ['toolbox:sw-updated', 'sessionStorage — one-time flag used to confirm a service-worker update after reload.'],
  ['toolbox:events', 'sessionStorage — last 50 analytics event names with timestamp and short non-personal properties, kept only for debugging in your own browser.'],
  ['_ga, _ga_<id>', 'cookies — Google Analytics 4 client and session identifiers (2-year expiry). Set only when GA4 is configured for the deployment and loaded; skipped with Global Privacy Control or Do Not Track and blocked by content blockers.'],
  ['toolbox:pinned-tools', 'localStorage — slugs of the tools you pinned (up to 12), so they appear under “Pinned tools” on the homepage and /tools/. Stored only in this browser and never sent anywhere.'],
  ['toolbox:tool-history', 'localStorage — slugs and timestamps of the last 20 tools you used, so they appear under “Recently used”. Stored only in this browser; clear it from the homepage or /tools/ at any time.'],
];

const EVENTS = [
  'tool_used — the tool identifier and whether the device was offline',
  'file_size_bucket — a coarse bucket such as “1MB-5MB”; never the exact size or the file name',
  'error_occurred — an error category such as “file_too_large”',
  'search_performed — query length and result count; never the query text',
  'pwa_install_prompt_shown / pwa_install_accepted / pwa_install_dismissed / pwa_installed',
  'offline_tool_used — the tool identifier',
  'sw_updated — confirms a new service-worker version took over',
];

export default function PrivacyPage() {
  return (
    <>
      <StructuredData data={[breadcrumbSchema(crumbs)]} />
      <div className="container-page py-10 sm:py-14">
        <div className="mx-auto max-w-3xl">
          <p className="eyebrow">Legal</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">Privacy policy</h1>
          <p className="mt-3 text-sm text-slate-500">Last updated: {LAST_UPDATED}</p>

          <div className="mt-8 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 sm:p-6">
            <h2 className="text-base font-bold text-emerald-900">The short version</h2>
            <ul className="mt-3 space-y-2 text-sm leading-6 text-emerald-900">
              {[
                'There is no Toolbox server and no database. We cannot see your files, text, images or results.',
                'Everything you type, paste or open is processed inside your browser tab.',
                'No account and no advertising cookies. The only optional third-party script is Google Analytics 4 (loaded only when the operator configured a measurement ID); it never sees what you type or open in a tool, and it is skipped when your browser sends Global Privacy Control or Do Not Track.',
                'Toolbox stores a few small preference flags on your device and caches the app so it works offline. You can clear both at any time.',
              ].map((line) => (
                <li key={line} className="flex gap-2.5">
                  <svg viewBox="0 0 24 24" className="mt-1 h-4 w-4 shrink-0 text-emerald-600" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="prose-block mt-10 max-w-none [&_h2]:mb-3 [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:tracking-tight [&_h2]:text-slate-900 [&_h3]:mb-2 [&_h3]:mt-6 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-slate-900 [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
            <h2>1. Who we are</h2>
            <p>
              Toolbox (“we”, “us”) operates this website, a collection of browser-based utilities. This policy explains
              what happens to information when you use it. By using Toolbox you agree to this policy.
            </p>

            <h2>2. Your files and inputs</h2>
            <p>
              Toolbox tools do not upload anything. Text you paste, files you select and settings you choose are read
              by JavaScript running on your device and are never transmitted to us or to any third party. Closing or
              refreshing a tool page discards the working data; we never store your files in localStorage,
              sessionStorage, IndexedDB or the service-worker cache.
            </p>
            <p>
              Image tools use the browser’s Canvas API and locally bundled libraries. Markdown previews, CSV parsing
              and QR generation use code served from this website — no third-party CDN is contacted when you use a
              tool.
            </p>

            <h2>3. Information stored on your device</h2>
            <p>
              To remember your choices and enable offline use, Toolbox stores a small amount of non-personal data on
              your device:
            </p>
            <div className="not-prose my-4 overflow-hidden rounded-2xl border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">Key</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Purpose</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {LOCAL_STORAGE_KEYS.map(([key, purpose]) => (
                    <tr key={key} className="align-top">
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-800">{key}</td>
                      <td className="px-4 py-3 leading-6 text-slate-600">{purpose}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>
              These values contain no personal information and never include file contents or tool input. You can
              remove them at any time through your browser’s site-data settings.
            </p>

            <h2>4. Analytics</h2>
            <p>
              We want to know which pages and tools are useful without learning anything about individuals. When the
              site operator has configured a measurement ID (a <code>G-…</code> ID), this deployment uses{' '}
              <strong>Google Analytics 4</strong>. In that case the browser loads Google’s <code>gtag.js</code> from{' '}
              <code>googletagmanager.com</code>, which sets first-party cookies such as <code>_ga</code> and{' '}
              <code>_ga_&lt;id&gt;</code> and sends Google: the pages you visit, the product events listed below, the
              referring page, your approximate location (derived from your IP address — IP addresses are not stored by
              Toolbox, and Google Analytics 4 does not log or store them), and general device, browser and screen
              information. Google acts as our data processor under the{' '}
              <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className="link">
                Google Privacy Policy
              </a>
              . We never send Google file names, file contents, text you paste, search terms or tool inputs, and we do
              not use Google Analytics for advertising, remarketing or ad personalisation.
            </p>
            <p>
              When no measurement ID is configured for a deployment, no Google script is requested at all and product
              events are only kept in a per-tab session buffer on your own device (see section 3).
            </p>
            <p>Product events are limited to the following names and coarse, non-identifying properties:</p>
            <ul>
              {EVENTS.map((event) => (
                <li key={event}>{event}</li>
              ))}
            </ul>
            <p>
              No event ever contains file names, file contents, text you typed, search terms, IP addresses stored by
              us, or precise device identifiers. We honour <strong>Global Privacy Control</strong> and{' '}
              <strong>Do Not Track</strong>: when your browser sends either signal, Google Analytics is not loaded.
              Content blockers that block <code>googletagmanager.com</code> or <code>google-analytics.com</code> also
              stop it completely; every tool keeps working either way.
            </p>

            <h2>5. Advertising</h2>
            <p>
              Toolbox displays one sponsored banner for a third-party product. It sits below the main listings on the
              homepage and category pages, below the tool’s instructions, FAQ and related links on tool pages — never
              above a tool’s controls — and beneath the content of informational pages such as this one. The banner is
              a plain image link: it loads no advertising script, sets no cookie and has no access to your file
              contents, tool input or results. Selecting it opens the advertiser’s website in a new tab, where that
              site’s own privacy policy applies. You can hide or block images without affecting any tool. Toolbox does
              not build personalised advertising profiles.
            </p>

            <h2>6. Service worker and offline cache</h2>
            <p>
              When you visit Toolbox in a production build, a service worker is registered to make the app work
              offline. It caches the app shell (pages, styles, scripts, icons and fonts) and the HTML of the launch
              tools in your browser’s Cache Storage. The cache is stored only on your device, is not readable by other
              websites and is removed when you clear site data or uninstall the app. On a new deployment, the updated
              service worker removes old Toolbox caches; we never force-reload a page while you are using a tool — you
              will see a “New version available — Refresh” notice instead.
            </p>

            <h2>7. Third parties</h2>
            <p>
              We do not sell data and have nothing to sell: we never receive it. The site is served through a CDN
              provider (Cloudflare) which, like any web host, processes standard request logs such as IP address,
              browser type and requested URL for delivery and security. Those logs never contain files or tool
              inputs. Toolbox does not embed social widgets, remote fonts, trackers or third-party scripts; every tool
              library is bundled with the site. The one exception is Google Analytics 4 (Google LLC), loaded from{' '}
              <code>googletagmanager.com</code> only when a measurement ID is configured and privacy signals allow it —
              see section 4.
            </p>

            <h2>8. Your rights and choices</h2>
            <ul>
              <li>Clear Toolbox data at any time via your browser’s site settings (cookies and site data).</li>
              <li>Uninstall the PWA to remove its cached pages and icons.</li>
              <li>Use private browsing to start each session without local preference flags.</li>
              <li>Block analytics or ad scripts with a content blocker; tools keep working.</li>
            </ul>

            <h2>9. Children’s privacy</h2>
            <p>
              Toolbox is a general-audience utility site and is not directed at children under 13. We do not knowingly
              collect personal information from anyone.
            </p>

            <h2>10. Changes to this policy</h2>
            <p>
              We will update this page whenever our practices change and revise the “last updated” date above.
              Significant changes will be noted on this page.
            </p>

            <h2>11. Contact</h2>
            <p>
              Questions about privacy can be raised through the contact details published in the site’s source
              repository. See also our <Link href="/terms/">terms of use</Link> and{' '}
              <Link href="/about/">about page</Link>.
            </p>
          </div>

          <BannerAd className="mt-12" />
        </div>
      </div>
    </>
  );
}
