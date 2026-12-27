import type { Metadata } from 'next';
import Link from 'next/link';
import BannerAd from '@/components/BannerAd';
import { pageAlternates } from '@/lib/seo';
import InstallButton from '@/components/InstallButton';
import { getPhase1Tools, getTool } from '@/lib/registry';
import { absUrl, toolUrl } from '@/lib/site';

const alternates = pageAlternates('/offline/');

export const metadata: Metadata = {
  title: { absolute: 'ऑफ़लाइन मोड और इंस्टॉल गाइड — बिना इंटरनेट के टूलबॉक्स चलाएँ | Toolbox' },
  description:
    'टूलबॉक्स को Android, iPhone, iPad, Windows, macOS या Linux पर ऐप की तरह इंस्टॉल करें। जानें कौन-से टूल्स ऑफ़लाइन काम करते हैं और अपडेट कैसे मिलते हैं।',
  alternates: {
    canonical: absUrl('/hi/offline/'),
    ...(alternates.languages ? { languages: alternates.languages } : {}),
  },
};

const STEPS = [
  {
    platform: 'Android (Chrome, Edge, Samsung Internet)',
    steps: [
      'ऑनलाइन रहते हुए ब्राउज़र में टूलबॉक्स खोलें।',
      'ब्राउज़र मेनू (⋮) पर टैप करें और “ऐप इंस्टॉल करें” या “होम स्क्रीन में जोड़ें” चुनें।',
      'पुष्टि करें — टूलबॉक्स एक नेटिव ऐप की तरह आपकी होम स्क्रीन और ऐप ड्रॉअर में दिखने लगेगा।',
      'शुरुआती टूल्स की कैशिंग पूरी होने के लिए ऑनलाइन रहते हुए इसे एक बार खोलें, फिर जाँचने के लिए एयरप्लेन मोड चालू करें।',
    ],
  },
  {
    platform: 'iPhone और iPad (Safari)',
    steps: [
      'ऑनलाइन रहते हुए Safari में टूलबॉक्स खोलें (iOS 16.4+ की सलाह दी जाती है)।',
      'टूलबार में Share बटन पर टैप करें।',
      'नीचे स्क्रॉल करें और “Add to Home Screen” पर टैप करें, फिर “Add”।',
      'ऑफ़लाइन कैश पूरा होने के लिए होम स्क्रीन से टूलबॉक्स को एक बार लॉन्च करें।',
    ],
  },
  {
    platform: 'डेस्कटॉप (Chrome, Edge, Brave)',
    steps: [
      'ऑनलाइन रहते हुए टूलबॉक्स पर जाएँ और एड्रेस बार में इंस्टॉल आइकन देखें — या ब्राउज़र मेनू खोलकर “टूलबॉक्स इंस्टॉल करें” चुनें।',
      '“इंस्टॉल करें” पर क्लिक करें। टूलबॉक्स अपनी अलग विंडो में खुलेगा, बिना ब्राउज़र टैब या एड्रेस बार के।',
      'इंस्टॉल के समय सभी शुरुआती टूल्स पहले से कैश हो जाते हैं; भारी लाइब्रेरीज़ उनके टूल के पहली बार उपयोग पर कैश होती हैं।',
    ],
  },
];

const OFFLINE_MATRIX: Array<[string, string]> = [
  ['टेक्स्ट टूल्स (वर्ड काउंटर, केस कन्वर्टर, सॉर्टर, स्लग जनरेटर…)', 'इंस्टॉल के बाद तुरंत ऑफ़लाइन काम करते हैं'],
  ['डेवलपर टूल्स (JSON, Base64, JWT, UUID, रेगेक्स, टाइमस्टैम्प, JSON↔CSV)', 'तुरंत ऑफ़लाइन काम करते हैं (JSON↔CSV को कैश होने के बाद अलग डाउनलोड की ज़रूरत नहीं)'],
  ['कैलकुलेटर (प्रतिशत, छूट, GST, EMI, चक्रवृद्धि ब्याज, उम्र, BMI, सैलरी)', 'तुरंत ऑफ़लाइन काम करते हैं'],
  ['जनरेटर (पासवर्ड, रैंडम नंबर, कलर पैलेट)', 'तुरंत ऑफ़लाइन काम करते हैं'],
  ['QR कोड जनरेटर और Markdown प्रीव्यूअर', 'उस टूल के पहली बार उपयोग के बाद ऑफ़लाइन काम करते हैं'],
  ['इमेज टूल्स (कंप्रेसर, रीसाइज़र, फ़ॉर्मेट कन्वर्टर, Image→Base64)', 'उस टूल के पहली बार उपयोग के बाद ऑफ़लाइन काम करते हैं'],
];

export default function OfflinePage() {
  const phase1 = getPhase1Tools();
  const tools = phase1
    .map((t) => getTool(t.slug))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="mx-auto max-w-3xl">
        <p className="eyebrow">प्रोग्रेसिव वेब ऐप (PWA)</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          टूलबॉक्स को ऑफ़लाइन इस्तेमाल करें — और इसे ऐप की तरह इंस्टॉल करें
        </h1>
        <p className="mt-4 text-lg leading-8 text-slate-600">
          टूलबॉक्स एक Progressive Web App (PWA) है। इसे एक बार इंस्टॉल करें और ऐप शेल के साथ-साथ शुरुआती सभी{' '}
          {phase1.length} टूल्स आपके डिवाइस पर स्टोर हो जाते हैं, ताकि नेटवर्क न होने पर भी ये तैयार रहें। न ऐप
          स्टोर, न अकाउंट, न डेटा प्लान की ज़रूरत।
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <InstallButton variant="hero" locale="hi" />
          <Link href="/tools/" className="btn btn-primary">
            कोई टूल खोलें
          </Link>
        </div>
        <p className="mt-2 text-xs text-slate-500">
          इंस्टॉल बटन अपने आप दिखता है जब आपका ब्राउज़र इंस्टॉल प्रॉम्प्ट देता है। iPhone और iPad पर नीचे बताए अनुसार
          Safari के Share मेनू का उपयोग करें।
        </p>

        <section aria-labelledby="install-heading" className="mt-12">
          <h2 id="install-heading" className="text-2xl font-bold tracking-tight text-slate-900">
            अपने डिवाइस पर कैसे इंस्टॉल करें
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
            ऑफ़लाइन क्या काम करता है?
          </h2>
          <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">टूल का प्रकार</th>
                  <th scope="col" className="px-4 py-3 font-semibold">ऑफ़लाइन व्यवहार</th>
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
            QR कोड, Markdown, CSV और इमेज प्रोसेसिंग के लिए भारी लाइब्रेरीज़ उनके टूल को पहली बार उपयोग करने पर डाउनलोड
            होती हैं और फिर ऑफ़लाइन उपयोग के लिए कैश हो जाती हैं। बाकी हर टूल इंस्टॉल के दौरान ही पहले से कैश हो जाता
            है।
          </p>
        </section>

        <section aria-labelledby="updates-heading" className="mt-12">
          <h2 id="updates-heading" className="text-2xl font-bold tracking-tight text-slate-900">
            अपडेट और आपका डेटा
          </h2>
          <div className="prose-block mt-3">
            <p>
              जब टूलबॉक्स अपडेट होता है, तो नया वर्शन बैकग्राउंड में डाउनलोड हो जाता है। आपको “नया वर्शन उपलब्ध है —
              रिफ़्रेश करें” की छोटी सूचना दिखेगी; पेज तभी रीलोड होता है जब आप चुनें, इसलिए काम के बीच में कुछ बाधित
              नहीं होता। नया वर्शन लागू होते ही पुराने कैश किए गए वर्शन अपने आप हट जाते हैं।
            </p>
            <p>
              ऑफ़लाइन कैश में ऐप ही होता है — पेज, स्क्रिप्ट, स्टाइल, आइकन और टूल्स की सूची। इसमें आपकी खोली गई
              फ़ाइलें या लिखा हुआ टेक्स्ट कभी नहीं होता। ब्राउज़र का साइट डेटा साफ़ करने पर कैश और प्रेफ़रेंस फ़्लैग हट
              जाते हैं; कुछ खोने को नहीं है क्योंकि कुछ भी कहीं और स्टोर नहीं हुआ था।
            </p>
          </div>
        </section>

        <section aria-labelledby="troubleshooting-heading" className="mt-12">
          <h2 id="troubleshooting-heading" className="text-2xl font-bold tracking-tight text-slate-900">
            समस्या निवारण
          </h2>
          <dl className="mt-4 space-y-4">
            {[
              [
                'मैं ऑफ़लाइन हुआ और टूल के बजाय “ऑफ़लाइन” पेज दिखा।',
                'यह पेज सिर्फ़ उन टूल्स या पेजों के लिए दिखता है जो अभी आपके डिवाइस पर कैश नहीं हुए हैं। फिर से कनेक्ट करें, वह टूल एक बार खोलें, और अगली बार वह ऑफ़लाइन उपलब्ध होगा।',
              ],
              [
                'इंस्टॉल बटन नहीं दिख रहा।',
                'इंस्टॉल प्रॉम्प्ट Chromium ब्राउज़र (Chrome, Edge, Samsung Internet) तब देते हैं जब आप कुछ समय साइट पर बिता चुके हों। iPhone और iPad पर Safari के Share मेनू से मैन्युअली इंस्टॉल करें। Firefox में डेस्कटॉप पर जहाँ उपलब्ध हो एड्रेस बार से “Install” का उपयोग करें, या साइट को अपनी होम स्क्रीन में जोड़ें।',
              ],
              [
                'मैं पहले से इंस्टॉल किया हुआ ऐप इस्तेमाल कर रहा हूँ।',
                'जब टूलबॉक्स इंस्टॉल किए हुए ऐप (standalone display) के रूप में चलता है, तो इंस्टॉल प्रॉम्प्ट और संकेत अपने आप छिप जाते हैं।',
              ],
              [
                'मैं नई शुरुआत चाहता हूँ।',
                'अपने ब्राउज़र की सेटिंग्स में इस साइट का साइट डेटा साफ़ करें, फिर रीलोड करें। अगली विज़िट पर ऐप की ताज़ा कॉपी डाउनलोड होगी।',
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
            हर ऑफ़लाइन-रेडी टूल
          </h2>
          <ul className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            {tools.map((tool) => (
              <li key={tool.slug}>
                <Link href={toolUrl(tool.category, tool.slug)} className="link">
                  {tool.nameHi ?? tool.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <BannerAd className="mt-12" locale="hi" />
      </div>
    </div>
  );
}
