import type { Metadata } from 'next';
import Link from 'next/link';
import BannerAd from '@/components/BannerAd';
import { pageAlternates } from '@/lib/seo';
import { absUrl } from '@/lib/site';

export const metadata: Metadata = {
  title: { absolute: 'Terms of Use | Toolbox' },
  description: 'Terms of use for Toolbox — free, browser-based utilities provided “as is”, without warranty.',
  alternates: pageAlternates('/terms/'),
  robots: { index: false, follow: true },
};

const LAST_UPDATED = '27 December 2026';

export default function TermsPage() {
  return (
    <div className="container-page py-10 sm:py-14">
      <div className="mx-auto max-w-3xl">
        <p className="eyebrow">Legal</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">Terms of use</h1>
        <p className="mt-3 text-sm text-slate-500">Last updated: {LAST_UPDATED}</p>

        <div className="prose-block mt-8 max-w-none [&_h2]:mb-3 [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:tracking-tight [&_h2]:text-slate-900 [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
          <h2>1. Acceptance</h2>
          <p>
            By accessing or using Toolbox you agree to these terms. If you do not agree, please do not use the site.
          </p>

          <h2>2. The service</h2>
          <p>
            Toolbox provides free utilities that run in your web browser. There are no accounts, no server-side
            processing and no storage of your files. We may add, change or remove tools at any time.
          </p>

          <h2>3. Acceptable use</h2>
          <ul>
            <li>Do not use Toolbox for unlawful purposes or to process material you have no right to handle.</li>
            <li>Do not attempt to disrupt the site, its hosting or other visitors, or probe it for vulnerabilities.</li>
            <li>Do not misrepresent Toolbox output as professional advice.</li>
          </ul>

          <h2>4. No warranty</h2>
          <p>
            Toolbox and its tools are provided “as is” and “as available”, without warranties of any kind, express or
            implied, including accuracy, fitness for a particular purpose or uninterrupted availability. Calculators
            are estimates for general guidance only.
          </p>

          <h2>5. Limitation of liability</h2>
          <p>
            To the fullest extent permitted by law, Toolbox and its contributors are not liable for any indirect,
            incidental or consequential loss, or for loss of data, profits or business, arising from your use of the
            site. You are responsible for keeping your own backups.
          </p>

          <h2>6. Intellectual property</h2>
          <p>
            The Toolbox name, design and site content are protected by applicable law. You receive no licence to copy
            or redistribute the site except as necessary to use it normally, or as permitted by the site’s open-source
            licence where one is published.
          </p>

          <h2>7. Third-party links and advertising</h2>
          <p>
            The site may link to third-party websites or display ads. We do not control those sites and are not
            responsible for their content or practices. See our <Link href="/privacy/">privacy policy</Link> for how
            advertising is handled.
          </p>

          <h2>8. Changes</h2>
          <p>
            We may update these terms from time to time. Continued use after changes are posted constitutes acceptance
            of the revised terms.
          </p>

          <h2>9. Governing law</h2>
          <p>
            These terms are governed by the laws of India, and the courts of India shall have exclusive jurisdiction
            over any dispute.
          </p>

          <h2>10. Contact</h2>
          <p>
            For questions about these terms, use the contact details published in the site’s source repository. You can
            also read more <Link href="/about/">about Toolbox</Link>.
          </p>
        </div>

        <BannerAd className="mt-12" />
      </div>
    </div>
  );
}
