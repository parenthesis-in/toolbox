import type { Metadata } from 'next';
import Link from 'next/link';
import BannerAd from '@/components/BannerAd';
import StructuredData from '@/components/StructuredData';
import { getActiveCategories } from '@/lib/categories';
import { getPhase1Tools, tools } from '@/lib/registry';
import { breadcrumbSchema, pageAlternates } from '@/lib/seo';
import { absUrl } from '@/lib/site';

const alternates = pageAlternates('/about/');

export const metadata: Metadata = {
  title: { absolute: 'टूलबॉक्स का परिचय — प्राइवेट, ऑफ़लाइन-रेडी ब्राउज़र टूल्स | Toolbox' },
  description:
    'टूलबॉक्स कैसे काम करता है: स्टैटिक पेज, क्लाइंट-साइड प्रोसेसिंग, कोई अपलोड नहीं और इंस्टॉल करने लायक ऑफ़लाइन ऐप। जानें आज क्या उपलब्ध है और हर टूल कैसे काम करता है।',
  alternates: {
    canonical: absUrl('/hi/about/'),
    ...(alternates.languages ? { languages: alternates.languages } : {}),
  },
};

const crumbs = [
  { name: 'होम', path: '/hi/' },
  { name: 'परिचय', path: '/hi/about/' },
];

const PRINCIPLES = [
  {
    title: 'आपके ब्राउज़र में चलता है',
    body: 'फ़ॉर्मेटिंग, हैशिंग, इमेज कम्प्रेशन और हर गणना मानक ब्राउज़र API से होती है — JavaScript, Web Crypto, Canvas, Web Workers। आपका इनपुट उसी टैब में प्रोसेस होता है जिसे आप देख रहे हैं, और टैब बंद करते ही वह गायब हो जाता है।',
    icon: (
      <path d="M4 5h16v11H4zM2 20h20M9 16v4M15 16v4" />
    ),
  },
  {
    title: 'बनावट से ही स्टैटिक',
    body: 'टूलबॉक्स पहले से सादी HTML, CSS और JavaScript फ़ाइलों में रेंडर होकर CDN से सर्व किया जाता है। कोई एप्लिकेशन सर्वर नहीं, कोई डेटाबेस नहीं और कोई ऐसी API नहीं जो आपकी फ़ाइलें प्राप्त कर सके — भले ही हम चाहें भी।',
    icon: <path d="M12 3 3 8l9 5 9-5-9-5ZM3 13l9 5 9-5M3 17.5l9 5 9-5" />,
  },
  {
    title: 'इंस्टॉल करने लायक और ऑफ़लाइन',
    body: 'टूलबॉक्स को Progressive Web App के रूप में अपनी होम स्क्रीन या डेस्कटॉप पर जोड़ें। एक सर्विस वर्कर ऐप शेल और शुरुआती सभी टूल्स को कैश कर लेता है, इसलिए वर्ड काउंटर, JSON टूल्स, कैलकुलेटर और जनरेटर बिना इंटरनेट कनेक्शन के भी चलते रहते हैं।',
    icon: <path d="M12 3v12m-5-4 5 5 5-5M5 21h14" />,
  },
];

export default function AboutPage() {
  const phase1 = getPhase1Tools();
  const categories = getActiveCategories(tools);

  return (
    <>
      <StructuredData
        data={[
          breadcrumbSchema(crumbs),
          {
            '@context': 'https://schema.org',
            '@type': 'AboutPage',
            name: 'टूलबॉक्स का परिचय',
            description:
              'टूलबॉक्स एक मुफ़्त संग्रह है जिसमें रोज़मर्रा की युटिलिटीज़ पूरी तरह आपके ब्राउज़र में चलती हैं — कोई अपलोड नहीं, कोई अकाउंट नहीं, और इंस्टॉल करने पर ऑफ़लाइन भी काम करता है।',
            url: absUrl('/hi/about/'),
            inLanguage: 'hi',
          },
        ]}
      />
      <div className="container-page py-10 sm:py-14">
        <div className="mx-auto max-w-3xl">
          <p className="eyebrow">परिचय</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            ऐसे टूल्स जो आपके डिवाइस पर ही रहते हैं
          </h1>
          <p className="mt-4 text-lg leading-8 text-slate-600">
            टूलबॉक्स रोज़मर्रा की {phase1.length} उपयोगी युटिलिटीज़ का एक मुफ़्त संग्रह है — वर्ड काउंटर, डेवलपर
            हेल्पर्स, इमेज टूल्स, कैलकुलेटर और जनरेटर — जो एक सरल नियम पर बना है: आपकी फ़ाइलें और इनपुट कभी आपका
            ब्राउज़र नहीं छोड़ते।
          </p>

          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {PRINCIPLES.map((item) => (
              <div key={item.title} className="card p-5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-100">
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    {item.icon}
                  </svg>
                </span>
                <h2 className="mt-4 text-base font-bold text-slate-900">{item.title}</h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">{item.body}</p>
              </div>
            ))}
          </div>

          <div className="prose-block mt-12">
            <h2 className="mb-4 text-2xl font-bold tracking-tight text-slate-900">प्राइवेसी-फ़र्स्ट क्यों?</h2>
            <p>
              ज़्यादातर “मुफ़्त ऑनलाइन टूल्स” अपना ख़र्च इसी से निकालते हैं कि आप उनमें क्या पेस्ट करते हैं, यह देखते
              रहते हैं। एक रिज़्यूमे, API कीज़ वाला JSON पेलोड, पासपोर्ट का स्कैन या सैलरी शीट — सब किसी ऐसे सर्वर पर
              पहुँच जाते हैं जिसे आप जाँच नहीं सकते। हमारा मानना है कि रोज़मर्रा की युटिलिटीज़ के लिए ऐसा सौदा नहीं
              होना चाहिए। जब प्रोसेसिंग आपके ब्राउज़र के अंदर ही होती है, तो लीक करने को कुछ नहीं, सँभाल कर रखने को
              कुछ नहीं और बेचने को कुछ नहीं।
            </p>
            <p>
              यही बनावट टूलबॉक्स को तेज़ भी बनाती है। पेज बिल्ड के समय ही पहले से रेंडर हो जाते हैं, इसलिए कंटेंट
              तुरंत दिखता है और हर टूल पेज सर्च इंजन के लिए JavaScript चलाए बिना भी पढ़ने योग्य होता है। ऐप इंस्टॉल
              करें और शुरुआती टूल्स आपके डिवाइस पर कैश हो जाते हैं — तब काम आता है जब Wi-Fi कट जाए या आप कनेक्ट
              करना ही न चाहें।
            </p>

            <h2 className="mb-4 mt-10 text-2xl font-bold tracking-tight text-slate-900">आज क्या उपलब्ध है</h2>
            <p>
              टूलबॉक्स में {categories.length} श्रेणियों के {phase1.length} टूल्स हैं:{' '}
              {categories.map((c) => c.nameHi ?? c.name).join(', ')}। हर एक इंस्टॉल के बाद ऑफ़लाइन काम करता है।
              शुरुआती सेट के साथ-साथ अब PDF मर्ज, स्प्लिट, रोटेट और पेज-से-इमेज कन्वर्ज़न, यूनिट और डेटा कन्वर्टर,
              तारीख़ और समय की युटिलिटीज़, CSS जनरेटर, बारकोड जनरेटर, JSON, XML और CSV व्यूअर, फ़ाइल लुकअप और कोड
              फ़ॉर्मेटर भी हैं — हर एक उसी ब्राउज़र-मात्र मानक पर बना है। होमपेज, श्रेणी हब और गाइड हिन्दी में भी
              उपलब्ध हैं, और इंस्टॉल किया गया ऐप आपके डिवाइस के शेयर मेनू से भेजी गई फ़ाइलें भी ले सकता है। आप अपने
              पसंदीदा टूल्स पिन कर सकते हैं और हाल में इस्तेमाल किए गए टूल्स की सूची देख सकते हैं — दोनों सिर्फ़
              आपके ब्राउज़र में ही रहते हैं।
            </p>

            <h2 className="mb-4 mt-10 text-2xl font-bold tracking-tight text-slate-900">टूलबॉक्स मुफ़्त कैसे रहता है</h2>
            <p>
              टूलबॉक्स का चलाने का ख़र्च लगभग शून्य है क्योंकि यह CDN पर रखी स्टैटिक फ़ाइलों का एक समूह है। हर पेज
              पर एक हाउस बैनर (“quieter corner” क्रिएटिव) दिखता है; टूल पेजों पर यह FAQ और संबंधित टूल्स के नीचे
              रहता है, कभी टूल के इंटरफ़ेस के ऊपर नहीं, और कोई भी विज्ञापन नेटवर्क आपका डेटा या फ़ाइलों का कंटेंट नहीं
              पाता। वैकल्पिक एक बार की{' '}
              <Link href="/pro/" className="link">
                टूलबॉक्स प्रो लाइसेंस
              </Link>{' '}
              हाउस बैनर हटा देता है, लेकिन हर टूल मुफ़्त ही रहता है।
            </p>
          </div>

          <div className="mt-12 flex flex-wrap gap-3">
            <Link href="/tools/" className="btn btn-primary">
              सभी {phase1.length} टूल्स ब्राउज़ करें
            </Link>
            <Link href="/hi/offline/" className="btn btn-secondary">
              इंस्टॉल और ऑफ़लाइन गाइड
            </Link>
            <Link href="/hi/privacy/" className="btn btn-secondary">
              प्राइवेसी नीति पढ़ें
            </Link>
            <Link href="/pro/" className="btn btn-secondary">
              टूलबॉक्स प्रो
            </Link>
          </div>

          <BannerAd className="mt-12" locale="hi" />
        </div>
      </div>
    </>
  );
}
