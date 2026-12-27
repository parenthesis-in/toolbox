import type { Category, ToolEntry } from './types';

export interface CategoryMeta {
  slug: Category;
  /** Plural display name used for hub headings, e.g. "Calculators". */
  name: string;
  /** Short label used inside SEO titles, e.g. "Calculator". */
  label: string;
  /** Short label used in the header navigation. */
  nav: string;
  /** One-line description for cards and meta descriptions. */
  tagline: string;
  /** 100–150 word unique introduction for the category hub. */
  intro: string;
  /** Tailwind classes for the icon tile. */
  accent: string;
  /* ---- Hindi localization (Phase 4) — rendered on the /hi/ hubs and shell ---- */
  /** Hindi plural display name, e.g. "टेक्स्ट टूल्स". */
  nameHi?: string;
  /** Hindi short label used in cards, badges and the search dropdown. */
  labelHi?: string;
  /** Hindi one-line description for cards and meta descriptions. */
  taglineHi?: string;
  /** Hindi short blurb for the homepage category grid. */
  blurbHi?: string;
  /** Hindi category introduction for the /hi/ hub pages. */
  introHi?: string;
}

export const CATEGORIES: Record<Category, CategoryMeta> = {
  text: {
    slug: 'text',
    nav: 'Text',
    name: 'Text Tools',
    label: 'Text',
    tagline: 'Count, clean, convert and reshape text without leaving your browser.',
    accent: 'bg-sky-50 text-sky-700 ring-sky-200',
    nameHi: 'टेक्स्ट टूल्स',
    labelHi: 'टेक्स्ट',
    taglineHi: 'अपने ब्राउज़र से बाहर निकले बिना टेक्स्ट गिनें, साफ़ करें, बदलें और नया रूप दें।',
    blurbHi: 'टेक्स्ट फ़ॉर्मेट करें, साफ़ करें और गिनें',
    intro:
      'Text is the most common thing people bring to a utility site, and it is also the most sensitive. Draft emails, messy CSV exports, keyword lists and half-finished articles rarely belong on a stranger’s server. These text tools run entirely inside your browser tab: paste or type your content, and every count, sort and replacement happens on your own device. Count words and characters for essays or social posts, switch between sentence case and camelCase, strip duplicate lines from a list, sort entries alphabetically or numerically, or generate placeholder copy for a mock-up. Each tool updates live as you type, needs no sign-up, and keeps working offline once Toolbox is installed as an app. Nothing you paste is uploaded, logged or stored after you close the tab.',
    introHi:
      'टेक्स्ट अक्सर किसी भी यूटिलिटी साइट पर लाई जाने वाली सबसे आम चीज़ है, और सबसे नाज़ुक भी। ईमेल के ड्राफ़्ट, बिखरे हुए CSV एक्सपोर्ट, कीवर्ड की सूचियाँ और अधूरे लेख किसी अजनबी के सर्वर पर नहीं जाने चाहिए। ये टेक्स्ट टूल्स पूरी तरह आपके ब्राउज़र टैब में चलते हैं: अपना कंटेंट पेस्ट या टाइप करें, और हर गिनती, छँटाई और बदलाव आपके ही डिवाइस पर होता है। निबंध या सोशल पोस्ट के लिए शब्द और अक्षर गिनें, sentence case और camelCase के बीच बदलें, सूची से डुप्लिकेट लाइनें हटाएँ, एंट्री को वर्णानुक्रम या संख्यात्मक क्रम में लगाएँ, या मॉक-अप के लिए प्लेसहोल्डर कॉपी बनाएँ। हर टूल टाइप करते ही लाइव अपडेट होता है, साइन-अप की ज़रूरत नहीं, और Toolbox ऐप इंस्टॉल करने पर यह ऑफ़लाइन भी काम करता रहता है। आप जो पेस्ट करते हैं वह अपलोड, लॉग या टैब बंद करने के बाद स्टोर नहीं होता।',
  },
  developer: {
    slug: 'developer',
    nav: 'Developer',
    name: 'Developer Tools',
    label: 'Developer',
    tagline: 'Format, validate, encode, hash and decode — all client-side.',
    accent: 'bg-violet-50 text-violet-700 ring-violet-200',
    nameHi: 'डेवलपर टूल्स',
    labelHi: 'डेवलपर',
    taglineHi: 'फ़ॉर्मेट, वैलिडेट, एनकोड, हैश और डिकोड — सब आपके ब्राउज़र में।',
    blurbHi: 'JSON फ़ॉर्मेट, वैलिडेट, एनकोड, हैश और डिकोड करें',
    intro:
      'Developer utilities often see the most confidential material on a laptop: API tokens, JWTs, production JSON payloads and customer exports. Pasting those into a random web form is a habit worth breaking. Every developer tool in Toolbox is a static page that processes your input locally using JavaScript and the Web Crypto API. Format or validate JSON with precise error positions, encode and decode Base64 or URLs, inspect JWT headers and claims without sending the token anywhere, generate UUIDs, hash text with SHA-256, test regular expressions, convert timestamps, preview Markdown, and move data between JSON and CSV. The interfaces are keyboard-friendly, the outputs are copy-ready, and once the page has loaded it works without a network connection — handy on flights, in server rooms and behind restrictive firewalls.',
    introHi:
      'डेवलपर यूटिलिटीज़ अक्सर लैपटॉप की सबसे गोपनीय सामग्री देखती हैं: API टोकन, JWT, प्रोडक्शन JSON पेलोड और कस्टमर एक्सपोर्ट। ऐसी चीज़ों को किसी अनजान वेब फ़ॉर्म में पेस्ट करने की आदत छोड़ देनी चाहिए। Toolbox का हर डेवलपर टूल एक स्टैटिक पेज है जो आपके इनपुट को JavaScript और Web Crypto API से स्थानीय रूप से प्रोसेस करता है। सटीक एरर पोज़िशन के साथ JSON फ़ॉर्मेट या वैलिडेट करें, Base64 या URL एनकोड और डिकोड करें, टोकन को कहीं भेजे बिना JWT हेडर और क्लेम देखें, UUID जनरेट करें, SHA-256 से टेक्स्ट हैश करें, रेगुलर एक्सप्रेशन टेस्ट करें, टाइमस्टैम्प बदलें, Markdown प्रीव्यू करें और JSON तथा CSV के बीच डेटा ले जाएँ। इंटरफ़ेस कीबोर्ड के अनुकूल हैं, आउटपुट कॉपी करने के लिए तैयार है, और पेज लोड होने के बाद बिना नेटवर्क भी काम करता है — फ़्लाइट में, सर्वर रूम में और सख़्त फ़ायरवॉल के पीछे।',
  },
  image: {
    slug: 'image',
    nav: 'Image',
    name: 'Image Tools',
    label: 'Image',
    tagline: 'Compress, resize and convert images locally — no uploads, ever.',
    accent: 'bg-rose-50 text-rose-700 ring-rose-200',
    nameHi: 'इमेज टूल्स',
    labelHi: 'इमेज',
    taglineHi: 'इमेज को अपने डिवाइस पर ही कम्प्रेस, रीसाइज़ और बदलें — कोई अपलोड नहीं।',
    blurbHi: 'इमेज को लोकल कम्प्रेस, रीसाइज़ और बदलें',
    intro:
      'Most online image editors ask you to upload a photo before they do anything, which means your pictures, screenshots or product shots sit on someone else’s disk. Toolbox takes the opposite approach. These image utilities open your file directly in the browser using the Canvas API and browser-image-compression, so a 6 MB phone photo can shrink to a few hundred kilobytes for a website or email attachment without ever crossing the network. Compress JPEG, PNG and WebP files, resize to exact dimensions or a percentage while locking the aspect ratio, convert between formats, turn an image into a Base64 data URI, or pick and convert colours between HEX, RGB and HSL. Processing happens on your device, so large or private images stay private. Once a tool has been used once, its code is cached and the tool keeps working offline.',
    introHi:
      'ज़्यादातर ऑनलाइन इमेज एडिटर कुछ भी करने से पहले आपसे फ़ोटो अपलोड करवाते हैं, यानी आपकी तस्वीरें, स्क्रीनशॉट या प्रोडक्ट शॉट्स किसी और की डिस्क पर रखी रहती हैं। Toolbox उल्टा रास्ता अपनाता है। ये इमेज यूटिलिटीज़ आपकी फ़ाइल को सीधे ब्राउज़र में Canvas API और browser-image-compression से खोलती हैं, ताकि 6 MB की फ़ोन फ़ोटो वेबसाइट या ईमेल अटैचमेंट के लिए कुछ सौ किलोबाइट तक सिमट जाए और नेटवर्क पार ही न करे। JPEG, PNG और WebP फ़ाइलें कम्प्रेस करें, सटीक आयामों या प्रतिशत में रीसाइज़ करें और आस्पेक्ट रेशियो लॉक रखें, फ़ॉर्मेट बदलें, इमेज को Base64 डेटा URI बनाएँ, या HEX, RGB और HSL के बीच रंग चुनें और बदलें। प्रोसेसिंग आपके डिवाइस पर होती है, इसलिए बड़ी या निजी इमेजें भी निजी रहती हैं। एक बार इस्तेमाल के बाद टूल का कोड कैश हो जाता है और यह ऑफ़लाइन भी चलता रहता है।',
  },
  calculators: {
    slug: 'calculators',
    nav: 'Calculators',
    name: 'Calculators',
    label: 'Calculator',
    tagline: 'Everyday money, health and date maths — with India-friendly GST, EMI and salary tools.',
    accent: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    nameHi: 'कैलकुलेटर',
    labelHi: 'कैलकुलेटर',
    taglineHi: 'रोज़मर्रा की पैसों, सेहत और तारीख़ की गणनाएँ — भारत के लिए GST, EMI और सैलरी टूल्स के साथ।',
    blurbHi: 'GST, EMI, सैलरी, BMI और रोज़मर्रा की गणनाएँ',
    intro:
      'Numbers feel personal: salaries, EMIs, medical reports and exam scores are not things anyone wants to hand to an unknown website. These calculators run the arithmetic on your own device and show their working, so you can check the formula as well as the answer. Work out percentages and discounts, add or remove GST with the correct CGST and SGST split, estimate a loan EMI, project compound interest with monthly contributions, calculate exact age in years, months and days, check BMI with healthy-weight ranges, and break down a salary into PF, professional tax and income-tax deductions under the new regime. Results update as you type, each tool explains its assumptions, and everything keeps working offline after you install Toolbox. Free, no sign-up, no data collected.',
    introHi:
      'संख्याएँ निजी लगती हैं: वेतन, EMI, मेडिकल रिपोर्ट और परीक्षा के अंक ऐसी चीज़ें हैं जिन्हें कोई भी किसी अनजान वेबसाइट को नहीं सौंपना चाहता। ये कैलकुलेटर गणना आपके ही डिवाइस पर करते हैं और पूरा तरीक़ा भी दिखाते हैं, ताकि आप जवाब के साथ-साथ फ़ॉर्मूला भी जाँच सकें। प्रतिशत और छूट निकालें, सही CGST और SGST बँटवारे के साथ GST जोड़ें या हटाएँ, लोन EMI का अनुमान लगाएँ, मासिक योगदान के साथ चक्रवृद्धि ब्याज देखें, वर्ष, महीने और दिनों में सटीक उम्र निकालें, स्वस्थ वज़न सीमा के साथ BMI जाँचें, और नई व्यवस्था के तहत वेतन को PF, प्रोफ़ेशनल टैक्स और आयकर कटौती में बाँटें। टाइप करते ही परिणाम बदलते हैं, हर टूल अपनी धारणाएँ समझाता है, और Toolbox इंस्टॉल करने के बाद सब कुछ ऑफ़लाइन भी चलता रहता है। मुफ़्त, साइन-अप नहीं, कोई डेटा इकट्ठा नहीं।',
  },
  generators: {
    slug: 'generators',
    nav: 'Generators',
    name: 'Generators',
    label: 'Generator',
    tagline: 'Create QR codes, strong passwords, random numbers and colour palettes.',
    accent: 'bg-amber-50 text-amber-700 ring-amber-200',
    nameHi: 'जनरेटर',
    labelHi: 'जनरेटर',
    taglineHi: 'QR कोड, मज़बूत पासवर्ड, रैंडम नंबर और रंग पैलेट बनाएँ।',
    blurbHi: 'QR कोड, पासवर्ड और रंग पैलेट',
    intro:
      'Sometimes you need something new rather than a calculation: a QR code for a shop counter, a password that is actually random, a fair dice roll for a giveaway, or a five-colour palette for a side project. These generators create that material right inside your browser using cryptographically secure randomness where it matters and the Canvas API for images. Build QR codes for links, UPI text or Wi-Fi details, generate long passwords with a strength meter and entropy readout, draw random numbers within any range without repeats, and explore colour schemes with one-click HEX and CSS export. Because nothing is generated on a server, there is no log of your passwords, your QR destinations or your giveaway winners. Install Toolbox once and every generator continues to work offline.',
    introHi:
      'कभी-कभी गणना नहीं, बल्कि कुछ नया चाहिए होता है: दुकान के काउंटर के लिए QR कोड, सचमुच रैंडम पासवर्ड, गिवअवे के लिए ईमानदार पासे का नतीजा, या साइड प्रोजेक्ट के लिए पाँच रंगों की पैलेट। ये जनरेटर वह सामग्री सीधे आपके ब्राउज़र में बनाते हैं, जहाँ ज़रूरी हो वहाँ cryptographically secure randomness और इमेज के लिए Canvas API का इस्तेमाल करते हुए। लिंक, UPI टेक्स्ट या Wi-Fi डिटेल के लिए QR कोड बनाएँ, स्ट्रेंथ मीटर और एंट्रॉपी रीडिंग के साथ लंबे पासवर्ड बनाएँ, किसी भी रेंज में दोहराव के बिना रैंडम नंबर निकालें, और एक क्लिक में HEX और CSS एक्सपोर्ट के साथ रंग योजनाएँ देखें। चूँकि कुछ भी सर्वर पर नहीं बनता, आपके पासवर्ड, QR गंतव्य या गिवअवे विजेताओं का कोई लॉग नहीं रहता। Toolbox एक बार इंस्टॉल करें और हर जनरेटर ऑफ़लाइन भी चलता रहेगा।',
  },
  pdf: {
    slug: 'pdf',
    nav: 'PDF',
    name: 'PDF Tools',
    label: 'PDF',
    tagline: 'Merge, split, rotate and extract PDF pages — entirely on your device.',
    accent: 'bg-orange-50 text-orange-700 ring-orange-200',
    nameHi: 'PDF टूल्स',
    labelHi: 'PDF',
    taglineHi: 'PDF पेज जोड़ें, अलग करें, घुमाएँ और निकालें — पूरी तरह आपके डिवाइस पर।',
    blurbHi: 'PDF पेज जोड़ें, अलग करें, घुमाएँ और बदलें',
    intro:
      'PDF is the format contracts, invoices, tickets, scans and reports arrive in, and small edits should not require a subscription or an upload to a stranger’s server. These browser-based PDF tools use pdf-lib and pdf.js to edit documents directly on your device: combine several files into one, split a PDF by page ranges or every N pages, rotate pages that were scanned sideways, pull selected pages into a new document, or turn a set of JPG and PNG images into a single PDF. Files stay in the tab and never cross the network, and your original downloads are left untouched — you only save the new document you create. The heavy PDF libraries load on first use and are then cached, so the tools keep working offline after that.',
    introHi:
      'PDF वह फ़ॉर्मेट है जिसमें अनुबंध, इनवॉइस, टिकट, स्कैन और रिपोर्ट आती हैं, और छोटे बदलावों के लिए किसी सब्सक्रिप्शन या अजनबी के सर्वर पर अपलोड की ज़रूरत नहीं होनी चाहिए। ये ब्राउज़र-आधारित PDF टूल्स pdf-lib और pdf.js से दस्तावेज़ सीधे आपके डिवाइस पर संपादित करते हैं: कई फ़ाइलें एक में जोड़ें, पेज रेंज या हर N पेज पर PDF अलग करें, तिरछे स्कैन किए गए पेज घुमाएँ, चुने हुए पेज नए दस्तावेज़ में निकालें, या JPG और PNG इमेज के सेट को एक PDF बनाएँ। फ़ाइलें टैब में ही रहती हैं और कभी नेटवर्क पार नहीं करतीं, और आपकी मूल डाउनलोड अछूती रहती हैं — आप केवल नया बनाया दस्तावेज़ सेव करते हैं। भारी PDF लाइब्रेरीज़ पहले इस्तेमाल पर लोड होती हैं और फिर कैश हो जाती हैं, इसलिए उसके बाद टूल ऑफ़लाइन भी काम करते हैं।',
  },
  converters: {
    slug: 'converters',
    nav: 'Converters',
    name: 'Converters',
    label: 'Converter',
    tagline: 'Convert length, weight, temperature, area, volume, speed, time and data units.',
    accent: 'bg-cyan-50 text-cyan-700 ring-cyan-200',
    nameHi: 'कन्वर्टर',
    labelHi: 'कन्वर्टर',
    taglineHi: 'लंबाई, वज़न, तापमान, क्षेत्रफल, आयतन, गति, समय और डेटा की इकाइयाँ बदलें।',
    blurbHi: 'लंबाई, वज़न, तापमान, डेटा और अन्य इकाइयाँ',
    intro:
      'Unit conversion should take a second, not a hunt through half-remembered formulas. These converters switch between metric and imperial units using exact, standardised factors: length from millimetres to miles, weight and mass from grams to tonnes, temperature across Celsius, Fahrenheit and Kelvin, plus area, volume, speed, time and digital data storage from bytes to terabytes. Type a value into either box and the other side updates instantly, with a short reference table of common conversions for quick checks. Everything is calculated in your browser from fixed factor tables, so nothing you enter is sent anywhere, and every converter keeps working offline after your first visit. Each page explains the formula, so you can verify the result yourself instead of trusting a black box.',
    introHi:
      'यूनिट कन्वर्ज़न में एक सेकंड लगना चाहिए, आधे-अधूरे याद फ़ॉर्मूलों की खोज नहीं। ये कन्वर्टर मीट्रिक और इम्पीरियल इकाइयों के बीच सटीक, मानकीकृत फ़ैक्टरों से बदलाव करते हैं: लंबाई मिलीमीटर से मील तक, वज़न और द्रव्यमान ग्राम से टन तक, तापमान सेल्सियस, फ़ारेनहाइट और केल्विन में, और साथ ही क्षेत्रफल, आयतन, गति, समय तथा डिजिटल डेटा स्टोरेज बाइट से टेराबाइट तक। किसी भी बॉक्स में मान टाइप करें और दूसरी तरफ़ तुरंत अपडेट हो जाता है, साथ में तुरंत जाँच के लिए आम रूपांतरणों की छोटी संदर्भ तालिका भी। सब कुछ आपके ब्राउज़र में तयशुदा फ़ैक्टर तालिकाओं से गिना जाता है, इसलिए आपका डाला हुआ कुछ भी कहीं नहीं भेजा जाता, और पहली विज़िट के बाद हर कन्वर्टर ऑफ़लाइन भी चलता है। हर पेज फ़ॉर्मूला समझाता है, ताकि आप किसी ब्लैक बॉक्स पर भरोसा करने के बजाय नतीजा ख़ुद जाँच सकें।',
  },
  files: {
    slug: 'files',
    nav: 'Files',
    name: 'File Tools',
    label: 'File',
    tagline: 'Look up extensions and MIME types, convert sizes, preview data and translate Markdown.',
    accent: 'bg-slate-100 text-slate-700 ring-slate-200',
    nameHi: 'फ़ाइल टूल्स',
    labelHi: 'फ़ाइल',
    taglineHi: 'एक्सटेंशन और MIME टाइप देखें, साइज़ बदलें, डेटा प्रीव्यू करें और Markdown अनुवाद करें।',
    blurbHi: 'साइज़, एक्सटेंशन, MIME टाइप, डेटा व्यूअर और Markdown',
    intro:
      'Files arrive in every shape: a .webp from a designer, a 3.4 GB download, a CSV export, an XML feed or a Markdown README. These browser-based file utilities help you make sense of them without uploading a single byte. Look up what a file extension or MIME type means, convert file sizes while estimating transfer times, preview JSON, XML and CSV data as readable trees and tables, or convert Markdown to HTML (and HTML back to Markdown) in either direction. Everything is parsed and rendered locally in your tab, so confidential exports and internal documentation never leave your device, and the pages keep working offline after your first visit. Every tool is free, needs no account and explains its limits in plain language.',
    introHi:
      'फ़ाइलें हर शक्ल में आती हैं: डिज़ाइनर से एक .webp, 3.4 GB की डाउनलोड, CSV एक्सपोर्ट, XML फ़ीड या Markdown README। ये ब्राउज़र-आधारित फ़ाइल यूटिलिटीज़ एक भी बाइट अपलोड किए बिना उन्हें समझने में मदद करती हैं। देखें कि कोई फ़ाइल एक्सटेंशन या MIME टाइप का क्या मतलब है, ट्रांसफ़र समय का अनुमान लगाते हुए फ़ाइल साइज़ बदलें, JSON, XML और CSV डेटा को पढ़ने लायक ट्री और टेबल में प्रीव्यू करें, या Markdown को HTML (और HTML को वापस Markdown) में बदलें। सब कुछ आपके टैब में स्थानीय रूप से पार्स और रेंडर होता है, इसलिए गोपनीय एक्सपोर्ट और आंतरिक दस्तावेज़ आपका डिवाइस कभी नहीं छोड़ते, और पहली विज़िट के बाद पेज ऑफ़लाइन भी काम करते हैं। हर टूल मुफ़्त है, खाते की ज़रूरत नहीं, और अपनी सीमाएँ साफ़ भाषा में बताता है।',
  },
  'date-time': {
    slug: 'date-time',
    nav: 'Date & Time',
    name: 'Date & Time Tools',
    label: 'Date & Time',
    tagline: 'Time zones, date maths, formatting, countdowns and focus timers — all in your browser.',
    accent: 'bg-teal-50 text-teal-700 ring-teal-200',
    nameHi: 'तारीख़ और समय टूल्स',
    labelHi: 'तारीख़ और समय',
    taglineHi: 'टाइम ज़ोन, तारीख़ की गणनाएँ, फ़ॉर्मेटिंग, काउंटडाउन और फ़ोकस टाइमर — सब आपके ब्राउज़र में।',
    blurbHi: 'टाइम ज़ोन, तारीख़ गणना, फ़ॉर्मेटिंग और टाइमर',
    intro:
      'Dates and times cause more missed meetings, late invoices and quiet bugs than almost any other everyday data. This collection of date and time tools handles the fiddly parts on your device: convert a meeting time between time zones, add or subtract days, months or years from a date, read and reformat dates with clear pattern tokens, find the ISO week number or weekday of any date, measure a duration between two times, or run a countdown, stopwatch or Pomodoro timer right in the tab. Daylight-saving changes, leap years and month lengths are handled carefully and explained wherever they matter. Nothing you enter is sent anywhere, and every tool keeps working offline once Toolbox has loaded it.',
    introHi:
      'तारीख़ और समय लगभग किसी भी रोज़मर्रा के डेटा से ज़्यादा छूटी मीटिंग, देर से भेजे गए इनवॉइस और चुपचाप पनपने वाली गड़बड़ियों की वजह बनते हैं। तारीख़ और समय टूल्स का यह संग्रह मुश्किल हिस्से आपके डिवाइस पर ही संभालता है: मीटिंग का समय टाइम ज़ोन के बीच बदलें, तारीख़ में दिन, महीने या वर्ष जोड़ें या घटाएँ, साफ़ पैटर्न टोकन के साथ तारीख़ें पढ़ें और नया फ़ॉर्मेट दें, किसी भी तारीख़ का ISO सप्ताह नंबर या सप्ताह का दिन निकालें, दो समय के बीच अवधि नापें, या टैब में ही काउंटडाउन, स्टॉपवॉच या पोमोडोरो टाइमर चलाएँ। डेलाइट-सेविंग बदलाव, लीप वर्ष और महीनों की लंबाई ध्यान से संभाले जाते हैं और जहाँ ज़रूरी हो वहाँ समझाए भी जाते हैं। आपका डाला हुआ कुछ भी कहीं नहीं भेजा जाता, और Toolbox लोड होने के बाद हर टूल ऑफ़लाइन भी काम करता रहता है।',
  },
};

/** Fixed category order from the PRD (§5.2): text, developer, image, pdf, calculators, converters, generators, files, date-time. */
export const CATEGORY_ORDER: Category[] = [
  'text',
  'developer',
  'image',
  'pdf',
  'calculators',
  'converters',
  'generators',
  'files',
  'date-time',
];

export function isCategory(value: string): value is Category {
  return (CATEGORY_ORDER as string[]).includes(value);
}

export function getCategoryMeta(category: Category): CategoryMeta {
  return CATEGORIES[category];
}

/** Categories that currently have at least one published tool. */
export function getActiveCategories(tools: ToolEntry[]): CategoryMeta[] {
  const present = new Set(tools.map((t) => t.category));
  return CATEGORY_ORDER.filter((c) => present.has(c)).map((c) => CATEGORIES[c]);
}

export function countByCategory(tools: ToolEntry[]): Record<Category, number> {
  const counts = Object.fromEntries(CATEGORY_ORDER.map((c) => [c, 0])) as Record<Category, number>;
  for (const t of tools) counts[t.category] += 1;
  return counts;
}
