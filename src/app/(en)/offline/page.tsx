import type { Metadata } from 'next';
import Link from 'next/link';
import BannerAd from '@/components/BannerAd';
import { pageAlternates } from '@/lib/seo';
import InstallButton from '@/components/InstallButton';
import { getPhase1Tools, getTool } from '@/lib/registry';
import { absUrl, toolUrl } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Offline Mode & Install Guide — Use Toolbox Without Internet',
  description:
    'Install Toolbox as an app on Android, iPhone, iPad, Windows, macOS or Linux. Learn which tools work offline and how updates are delivered.',
  alternates: pageAlternates('/offline/'),
};

const STEPS = [
  {
    platform: 'Android (Chrome, Edge, Samsung Internet)',
    steps: [
      'Open Toolbox in the browser while you are online.',
      'Tap the browser menu (⋮) and choose “Install app” or “Add to Home screen”.',
      'Confirm — Toolbox appears on your home screen and app drawer like a native app.',
      'Open it once while online so the launch tools finish caching, then turn on airplane mode to test.',
    ],
  },
  {
    platform: 'iPhone & iPad (Safari)',
    steps: [
      'Open Toolbox in Safari (iOS 16.4+ recommended) while online.',
      'Tap the Share button in the toolbar.',
      'Scroll down and tap “Add to Home Screen”, then “Add”.',
      'Launch Toolbox from the home screen once so the offline cache completes.',
    ],
  },
  {
    platform: 'Desktop (Chrome, Edge, Brave)',
    steps: [
      'Visit Toolbox while online and look for the install icon in the address bar — or open the browser menu and pick “Install Toolbox”.',
      'Click “Install”. Toolbox opens in its own window with no browser tabs or address bar.',
      'All launch tools are precached at install time; heavy libraries are cached the first time you use their tool.',
    ],
  },
];

const OFFLINE_MATRIX: Array<[string, string]> = [
  ['Text tools (word counter, case converter, sorter, slug generator…)', 'Works immediately offline after install'],
  ['Developer tools (JSON, Base64, JWT, UUID, regex, timestamp, JSON↔CSV)', 'Works immediately offline (JSON↔CSV needs no extra download once cached)'],
  ['Calculators (percentage, discount, GST, EMI, compound interest, age, BMI, salary)', 'Works immediately offline'],
  ['Generators (password, random number, colour palette)', 'Works immediately offline'],
  ['QR code generator and Markdown previewer', 'Works offline after the first use of that tool'],
  ['Image tools (compressor, resizer, format converter, Image→Base64)', 'Works offline after the first use of that tool'],
];

export default function OfflinePage() {
  const phase1 = getPhase1Tools();
  const tools = phase1
    .map((t) => getTool(t.slug))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="mx-auto max-w-3xl">
        <p className="eyebrow">Progressive Web App</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Use Toolbox offline — and install it like an app
        </h1>
        <p className="mt-4 text-lg leading-8 text-slate-600">
          Toolbox is a Progressive Web App (PWA). Install it once and the app shell plus all {phase1.length} launch
          tools are stored on your device, ready when the network is not. No app store, no account, no data plan
          needed.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <InstallButton variant="hero" />
          <Link href="/tools/" className="btn btn-primary">
            Open a tool
          </Link>
        </div>
        <p className="mt-2 text-xs text-slate-500">
          The install button appears automatically when your browser offers an install prompt. On iPhone and iPad, use
          Safari’s Share menu as described below.
        </p>

        <section aria-labelledby="install-heading" className="mt-12">
          <h2 id="install-heading" className="text-2xl font-bold tracking-tight text-slate-900">
            How to install on your device
          </h2>
          <div className="mt-5 space-y-4">
            {STEPS.map((block) => (
              <div key={block.platform} className="card p-5 sm:p-6">
                <h3 className="text-base font-bold text-slate-900">{block.platform}</h3>
                <ol className="mt-3 space-y-2.5">
                  {block.steps.map((step, index) => (
                    <li key={index} className="flex gap-3 text-sm leading-6 text-slate-600">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-100 text-[11px] font-bold text-brand-800" aria-hidden="true">
                        {index + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="matrix-heading" className="mt-12">
          <h2 id="matrix-heading" className="text-2xl font-bold tracking-tight text-slate-900">
            What works offline?
          </h2>
          <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Tool type</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Offline behaviour</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {OFFLINE_MATRIX.map(([type, behavior]) => (
                  <tr key={type} className="align-top">
                    <td className="px-4 py-3 font-medium text-slate-800">{type}</td>
                    <td className="px-4 py-3 leading-6 text-slate-600">{behavior}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm text-slate-500">
            Heavy libraries for QR codes, Markdown, CSV and image processing are downloaded the first time you use
            their tool and then cached for offline use. Every other tool is precached during install.
          </p>
        </section>

        <section aria-labelledby="updates-heading" className="mt-12">
          <h2 id="updates-heading" className="text-2xl font-bold tracking-tight text-slate-900">
            Updates and your data
          </h2>
          <div className="prose-block mt-3">
            <p>
              When Toolbox is updated, the new version is downloaded in the background. You will see a small “New
              version available — Refresh” notice; the page reloads only when you choose to, so nothing is interrupted
              mid-task. Old cached versions are removed automatically once the new one takes over.
            </p>
            <p>
              The offline cache contains the app itself — pages, scripts, styles, icons and the list of tools. It
              never contains files you opened or text you typed. Clearing your browser’s site data removes the cache
              and any preference flags; nothing is lost because nothing was stored elsewhere.
            </p>
          </div>
        </section>

        <section aria-labelledby="troubleshooting-heading" className="mt-12">
          <h2 id="troubleshooting-heading" className="text-2xl font-bold tracking-tight text-slate-900">
            Troubleshooting
          </h2>
          <dl className="mt-4 space-y-4">
            {[
              [
                'I went offline and saw an “Offline” page instead of the tool.',
                'That page appears only for tools or pages that were not cached on your device yet. Reconnect, open the tool once, and it will be available offline next time.',
              ],
              [
                'The install button is not showing.',
                'Install prompts are offered by Chromium browsers (Chrome, Edge, Samsung Internet) after you have spent a little time on the site. On iPhone and iPad, install manually from Safari’s Share menu. In Firefox, use “Install” from the address bar on desktop where available, or add the site to your home screen.',
              ],
              [
                'I am already using the installed app.',
                'When Toolbox runs as an installed app (standalone display), install prompts and hints are hidden automatically.',
              ],
              [
                'I want a clean start.',
                'Clear site data for this site in your browser settings, then reload. The next visit downloads a fresh copy of the app.',
              ],
            ].map(([q, a]) => (
              <div key={q} className="card p-5">
                <dt className="text-sm font-bold text-slate-900">{q}</dt>
                <dd className="mt-1.5 text-sm leading-6 text-slate-600">{a}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="offline-tools-heading" className="mt-12">
          <h2 id="offline-tools-heading" className="text-2xl font-bold tracking-tight text-slate-900">
            Every offline-ready tool
          </h2>
          <ul className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            {tools.map((tool) => (
              <li key={tool.slug}>
                <Link href={toolUrl(tool.category, tool.slug)} className="link">
                  {tool.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <BannerAd className="mt-12" />
      </div>
    </div>
  );
}
