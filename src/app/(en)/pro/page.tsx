import type { Metadata } from 'next';
import BannerAd from '@/components/BannerAd';
import ProClient from '@/components/ProClient';
import { getProCheckoutUrl, getProPublicKey } from '@/lib/pro';
import { absUrl } from '@/lib/site';

export const metadata: Metadata = {
  title: { absolute: 'Toolbox Pro — One-Time Licence, No Banner Ads, No Account' },
  description:
    'Support Toolbox with an optional one-time Pro licence. It removes the house banner on every page and is verified offline with a signed key — no account, no tracking.',
  alternates: { canonical: absUrl('/pro/') },
};

const FAQ = [
  {
    q: 'What does Toolbox Pro include?',
    a: 'Pro is a one-time licence that removes the house advertisement (the “quieter corner” banner) from every page on the browser where it is activated. Every tool, the offline app and future updates stay free either way — Pro is a way to support the project.',
  },
  {
    q: 'Do I need an account or an internet connection to use Pro?',
    a: 'No. After purchase you receive a licence key starting with TBX1. Paste it on this page once; the key is checked in your browser with Web Crypto and stored locally. From then on Pro works offline and makes no network requests.',
  },
  {
    q: 'On how many devices can I use my key?',
    a: 'A key is not tied to a device or an account. Activate it on the browsers you personally use. Each browser stores the key separately, and you can remove it at any time from this page.',
  },
  {
    q: 'Does Pro change how my files are handled?',
    a: 'No. Every Toolbox tool already processes data entirely in your browser and never uploads files. Pro only hides the house banner and does not unlock, restrict or change any tool.',
  },
];

export default function ProPage() {
  const checkoutUrl = getProCheckoutUrl();
  const configured = getProPublicKey().length > 0;

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="mx-auto max-w-4xl">
        <p className="eyebrow">Toolbox Pro</p>
        <h1 className="mt-2 max-w-3xl text-balance text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Support Toolbox with a one-time Pro licence
        </h1>
        <p className="mt-4 max-w-3xl text-lg leading-8 text-slate-600">
          Toolbox is free and always will be. If you would like to back its development, Toolbox Pro is an optional one-time
          purchase that removes the single house banner from every page — verified entirely on your device, with no account and
          no tracking.
        </p>

        <ProClient checkoutUrl={checkoutUrl} configured={configured} />

        <section aria-labelledby="pro-faq" className="mt-12 border-t border-slate-200 pt-8">
          <h2 id="pro-faq" className="text-xl font-bold tracking-tight text-slate-900">
            Toolbox Pro questions
          </h2>
          <dl className="mt-4 divide-y divide-slate-200">
            {FAQ.map((item) => (
              <div key={item.q} className="py-4">
                <dt className="text-sm font-semibold text-slate-900">{item.q}</dt>
                <dd className="mt-1.5 text-sm leading-6 text-slate-600">{item.a}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      {/* Banner beneath the page content (hidden automatically for active Pro licences). */}
      <BannerAd className="mx-auto mt-12 max-w-4xl" />
    </div>
  );
}
