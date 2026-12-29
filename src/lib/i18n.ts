/**
 * Lightweight, dependency-free localization for the app shell and the /hi/ core pages
 * (Phase 4). English lives at the root; Hindi lives under /hi/.
 *
 * Scope (chosen for Phase 4): the shell (header, search, footer, install prompts, offline
 * indicator, service-worker toasts, banner labels) and the core pages — homepage, the
 * nine category hubs and the static pages (about, privacy, terms, offline, 404).
 * Tool interfaces and their long-form copy stay in English; every /hi/ hub links to the
 * same tool pages and says so.
 *
 * Kept free of React/Next imports so it can be unit-tested and used from server
 * components, client components and build scripts alike.
 */

export type Locale = 'en' | 'hi';

export const LOCALES = ['en', 'hi'] as const;
export const DEFAULT_LOCALE: Locale = 'en';

/** BCP 47 tag for <html lang> and og:locale. */
export const HTML_LANG: Record<Locale, string> = { en: 'en', hi: 'hi' };
export const OG_LOCALE: Record<Locale, string> = { en: 'en_US', hi: 'hi_IN' };

/** English paths that have a Hindi counterpart under /hi/. Categories are handled separately. */
export const LOCALIZED_STATIC_PATHS = ['/', '/about/', '/privacy/', '/terms/', '/offline/'] as const;

export function isLocale(value: unknown): value is Locale {
  return value === 'en' || value === 'hi';
}

/* ------------------------------------------------------------------ */
/* Path helpers (app-relative paths, never including the deployment base path) */
/* ------------------------------------------------------------------ */

function normalizePath(pathname: string): string {
  let p = (pathname || '/').split(/[?#]/)[0] || '/';
  if (!p.startsWith('/')) p = `/${p}`;
  if (p !== '/' && !p.endsWith('/')) p = `${p}/`;
  return p.replace(/\/{2,}/g, '/');
}

/** Locale implied by an app-relative pathname: "/hi", "/hi/…" → hi, everything else → en. */
export function localeFromPath(pathname: string | null | undefined): Locale {
  const p = normalizePath(pathname ?? '/');
  return p === '/hi/' || p.startsWith('/hi/') ? 'hi' : 'en';
}

/** Split an app-relative pathname into its locale and the English-space path. */
export function splitLocalePath(pathname: string | null | undefined): { locale: Locale; path: string } {
  const p = normalizePath(pathname ?? '/');
  if (p === '/hi/') return { locale: 'hi', path: '/' };
  if (p.startsWith('/hi/')) return { locale: 'hi', path: p.slice(3) };
  return { locale: 'en', path: p };
}

const CATEGORY_SEGMENT_RE = /^\/tools\/([a-z-]+)\/$/;

/**
 * Hindi equivalent of an English-space core path, or null when the path has no Hindi page
 * (tool pages, /tools/ explorer, /pro/, /share-target/…).
 */
export function hindiPathFor(englishPath: string): string | null {
  const p = normalizePath(englishPath);
  if ((LOCALIZED_STATIC_PATHS as readonly string[]).includes(p)) {
    return p === '/' ? '/hi/' : `/hi${p}`;
  }
  const match = CATEGORY_SEGMENT_RE.exec(p);
  if (match) {
    const slug = match[1];
    // The category list is duplicated here (tiny) so this module stays free of registry/data imports.
    if (
      ['text', 'developer', 'image', 'pdf', 'calculators', 'converters', 'generators', 'files', 'date-time'].includes(slug)
    ) {
      return `/hi/tools/${slug}/`;
    }
  }
  return null;
}

/** English equivalent of a Hindi core path ("/hi/tools/text/" → "/tools/text/"). */
export function englishPathFor(hindiPath: string): string {
  const { locale, path } = splitLocalePath(hindiPath);
  return locale === 'hi' ? path : normalizePath(hindiPath);
}

/**
 * href for switching language from the current app-relative pathname.
 *  - From a tool page, "hi" goes to that tool's category hub (the closest Hindi page).
 *  - From /hi/…, "en" goes to the matching English page.
 */
export function switchLocaleHref(pathname: string | null | undefined, target: Locale): string {
  const { locale, path } = splitLocalePath(pathname);
  if (target === locale) return locale === 'hi' ? `/hi${path === '/' ? '/' : path}` : path;
  if (target === 'hi') {
    const direct = hindiPathFor(path);
    if (direct) return direct;
    const toolMatch = /^\/tools\/([a-z-]+)\/[a-z0-9-]+\/$/.exec(path);
    if (toolMatch) {
      const hub = hindiPathFor(`/tools/${toolMatch[1]}/`);
      if (hub) return hub;
    }
    return '/hi/';
  }
  // Switching to English from a Hindi path.
  return path;
}

/**
 * hreflang alternates for a core page (English-space path). Returns null for pages that
 * have no Hindi counterpart (tool pages, /tools/, /pro/…).
 */
export function languageAlternates(englishPath: string): { en: string; hi: string; 'x-default': string } | null {
  const hi = hindiPathFor(englishPath);
  if (!hi) return null;
  const en = normalizePath(englishPath);
  return { en, hi, 'x-default': en };
}

/* ------------------------------------------------------------------ */
/* Dictionaries                                                        */
/* ------------------------------------------------------------------ */

export interface Dictionary {
  skipToContent: string;
  languageLabel: string;
  languageNames: { en: string; hi: string };
  nav: {
    tools: string;
    openMenu: string;
    menu: string;
    categories: string;
    allTools: string;
    about: string;
    privacy: string;
    offlineGuide: string;
    pro: string;
    mobile: string;
    home: string;
  };
  search: {
    label: string;
    placeholder: (count: number) => string;
    placeholderFallback: string;
    loading: string;
    indexErrorTitle: string;
    indexErrorBefore: string;
    browseAll: string;
    noResults: (query: string) => string;
    browseAllArrow: string;
    listLabel: string;
    navigateHint: string;
    openHint: string;
  };
  footer: {
    homeAria: string;
    tagline: string;
    blurb: string;
    privacyNote: string;
    toolsHeading: string;
    allTools: string;
    categoriesHeading: string;
    aboutHeading: string;
    about: string;
    offlineGuide: string;
    browseAll: string;
    pro: string;
    privacyHeading: string;
    privacy: string;
    terms: string;
    offlineHow: string;
    copyright: (year: number) => string;
    bottomTagline: string;
    toolsAria: string;
    categoriesAria: string;
    aboutAria: string;
    privacyAria: string;
  };
  home: {
    metaTitle: string;
    metaDescription: string;
    heroTitleBefore: string;
    heroTitleHighlight: string;
    heroTitleAfter: string;
    heroSubtitle: string;
    browseAll: string;
    browseAllHref: string;
    trustLine: string[];
    popularNow: string;
    categoriesHeading: string;
    categoriesCount: (count: number) => string;
    toolCount: (count: number) => string;
    featuredHeading: string;
    viewAllTools: (count: number) => string;
    whyAria: string;
    features: Array<{ title: string; body: string }>;
    proseHeading: string;
    prose: string[];
  };
  hub: {
    home: string;
    tools: string;
    toolCountLine: (count: number) => string;
    interfaceNote: string;
    exploreOther: string;
    allTools: string;
    allToolsHref: string;
    popularIn: (name: string) => string;
    metaDescription: (count: number, name: string, tagline: string) => string;
    metaTitle: (name: string, count: number) => string;
  };
  personal: {
    pinnedHeading: string;
    recentHeading: string;
    clearHistory: string;
    pinTool: (name: string) => string;
    unpinTool: (name: string) => string;
    pinLabel: string;
    pinnedLabel: string;
    unpinLabel: string;
  };
  install: {
    promptAria: string;
    headerCta: string;
    heroCta: string;
    linkTitle: string;
    promptTitle: string;
    promptBody: string;
    installBtn: string;
    notNow: string;
    iosTitle: string;
    iosBeforeShare: string;
    iosShareLabel: string;
    iosBetween: string;
    iosAddLabel: string;
    iosAfter: string;
    dismissIos: string;
  };
  offlineIndicator: string;
  sw: {
    updateAvailable: string;
    refresh: string;
    dismissUpdate: string;
    offlineReady: string;
    dismissOffline: string;
  };
  banner: {
    advertisement: string;
    sponsored: string;
    ariaLabel: string;
    imgAlt: string;
  };
  notFound: {
    title: string;
    body: string;
    browseAll: string;
    home: string;
  };
}

const en: Dictionary = {
  skipToContent: 'Skip to content',
  languageLabel: 'Language',
  languageNames: { en: 'English', hi: 'हिन्दी' },
  nav: {
    tools: 'Tools',
    openMenu: 'Open navigation menu',
    menu: 'Menu',
    categories: 'Categories',
    allTools: 'All tools',
    about: 'About',
    privacy: 'Privacy',
    offlineGuide: 'Offline & install guide',
    pro: 'Toolbox Pro',
    mobile: 'Mobile',
    home: 'Home',
  },
  search: {
    label: 'Search tools',
    placeholder: (count) => `Search ${count} tools…`,
    placeholderFallback: 'Search tools…',
    loading: 'Loading search…',
    indexErrorTitle: 'Search index could not be loaded.',
    indexErrorBefore: 'Check your connection, or ',
    browseAll: 'browse all tools',
    noResults: (query) => `No tools match “${query}” yet.`,
    browseAllArrow: 'Browse all tools →',
    listLabel: 'Matching tools',
    navigateHint: 'to navigate',
    openHint: 'to open',
  },
  footer: {
    homeAria: 'Toolbox — home',
    tagline: 'Simple Tools. Big Productivity.',
    blurb:
      'Free, privacy-first online tools that run entirely in your browser. No uploads, no accounts — and the core tools keep working offline once installed.',
    privacyNote: 'Your files never leave your device.',
    toolsHeading: 'Tools',
    allTools: 'All tools →',
    categoriesHeading: 'Categories',
    aboutHeading: 'About',
    about: 'About Toolbox',
    offlineGuide: 'Offline & install guide',
    browseAll: 'Browse all tools',
    pro: 'Toolbox Pro',
    privacyHeading: 'Privacy & security',
    privacy: 'Privacy policy',
    terms: 'Terms of use',
    offlineHow: 'How offline caching works',
    copyright: (year) => `© ${year} Nook · Parenthesis India Tech Solutions. Free tools for everyone.`,
    bottomTagline: '100% browser-based · No upload · Works offline',
    toolsAria: 'Popular tools',
    categoriesAria: 'Categories',
    aboutAria: 'About Toolbox',
    privacyAria: 'Privacy and security',
  },
  home: {
    metaTitle: 'Toolbox — Free Privacy-First Online Tools (Installable, No Upload)',
    metaDescription:
      '112 free browser-based tools for text, code, images, PDF, files and everyday maths. No uploads, no sign-up — your files stay on your device, and it works offline.',
    heroTitleBefore: 'Free Online Tools That ',
    heroTitleHighlight: 'Never Upload',
    heroTitleAfter: ' Your Files — Installable Offline',
    heroSubtitle:
      'Toolbox runs entirely in your browser. No signup, no server, no file uploads — and once installed, it works offline.',
    browseAll: 'Browse all tools',
    browseAllHref: '/tools/',
    trustLine: ['100% browser-based', 'No uploads', 'Works offline', 'Free forever'],
    popularNow: 'Popular right now:',
    categoriesHeading: 'Browse by category',
    categoriesCount: (count) => `${count} categories`,
    toolCount: (count) => `${count} ${count === 1 ? 'tool' : 'tools'} · works offline`,
    featuredHeading: 'Popular tools',
    viewAllTools: (count) => `View all ${count} tools →`,
    whyAria: 'Why Toolbox',
    features: [
      {
        title: 'Private by design',
        body: 'All processing happens on your computer. Your data never leaves your browser.',
      },
      {
        title: 'Instant',
        body: 'No loading delays, no network roundtrips, no server queues.',
      },
      {
        title: 'Installable and offline',
        body: 'Works fully without an internet connection once installed as a PWA.',
      },
    ],
    proseHeading: 'A quieter corner of the web for everyday tools',
    prose: [
      'Most free online tools make you upload a file to a server you know nothing about. Toolbox takes the opposite approach: every utility is a static page that runs entirely in your browser using JavaScript, the Web Crypto API and Canvas, so documents, photos, tokens and numbers never leave your device. Count words, format JSON, compress images, calculate GST and EMI, or generate QR codes with no sign-up and no cost.',
      'Because the pages are pre-rendered and cached by a service worker, Toolbox is fast and works offline once installed as a Progressive Web App. It is free online tooling without the usual trade-off — privacy, speed and offline access in one place, on desktop and mobile.',
    ],
  },
  hub: {
    home: 'Home',
    tools: 'Tools',
    toolCountLine: (count) => `${count} free ${count === 1 ? 'tool' : 'tools'} · works offline · nothing uploaded`,
    interfaceNote: '',
    exploreOther: 'Explore other categories',
    allTools: 'All tools →',
    allToolsHref: '/tools/',
    popularIn: (name) => `Popular in ${name}`,
    metaDescription: (count, name, tagline) =>
      `${count} free ${name.toLowerCase()} that run entirely in your browser — no uploads, no sign-up, works offline. ${tagline}`.slice(0, 160),
    metaTitle: (name, count) => {
      const full = `${name} — ${count} Free Browser-Based Tools | Toolbox`;
      if (full.length <= 70) return full;
      return `${name} — ${count} Free Tools | Toolbox`;
    },
  },
  personal: {
    pinnedHeading: 'Pinned tools',
    recentHeading: 'Recently used',
    clearHistory: 'Clear history',
    pinTool: (name) => `Pin ${name}`,
    unpinTool: (name) => `Unpin ${name}`,
    pinLabel: 'Pin tool',
    pinnedLabel: 'Pinned',
    unpinLabel: 'Unpin tool',
  },
  install: {
    promptAria: 'Install Toolbox app',
    headerCta: 'Install app',
    heroCta: 'Install Toolbox',
    linkTitle: 'How to install Toolbox on your device',
    promptTitle: 'Install Toolbox',
    promptBody: 'Add the app to your device for one-tap access and offline tools.',
    installBtn: 'Install',
    notNow: 'Not now',
    iosTitle: 'Add Toolbox to your Home Screen',
    iosBeforeShare: 'Tap ',
    iosShareLabel: 'Share',
    iosBetween: ' in Safari, then choose ',
    iosAddLabel: 'Add to Home Screen',
    iosAfter: '.',
    dismissIos: 'Dismiss install hint',
  },
  offlineIndicator: 'Offline — tools still work',
  sw: {
    updateAvailable: 'New version available',
    refresh: 'Refresh',
    dismissUpdate: 'Dismiss update notice',
    offlineReady: 'Toolbox is ready to work offline',
    dismissOffline: 'Dismiss offline notice',
  },
  banner: {
    advertisement: 'Advertisement',
    sponsored: 'Sponsored',
    ariaLabel:
      'Advertisement: A quieter corner of the web — designed for deep reading, reflection, and focused spaces. Visit nook.parenthesis.in (opens in a new tab)',
    imgAlt:
      'A quieter corner of the web — designed for deep reading, reflection, and focused spaces. Visit nook.parenthesis.in.',
  },
  notFound: {
    title: 'This page could not be found',
    body: 'The link may be outdated or mistyped. Every Toolbox tool lives at a stable address — start from the tool index instead.',
    browseAll: 'Browse all tools',
    home: 'Go to homepage',
  },
};

const hi: Dictionary = {
  skipToContent: 'मुख्य सामग्री पर जाएँ',
  languageLabel: 'भाषा',
  languageNames: { en: 'English', hi: 'हिन्दी' },
  nav: {
    tools: 'टूल्स',
    openMenu: 'नेविगेशन मेनू खोलें',
    menu: 'मेनू',
    categories: 'श्रेणियाँ',
    allTools: 'सभी टूल्स',
    about: 'परिचय',
    privacy: 'प्राइवेसी',
    offlineGuide: 'ऑफ़लाइन और इंस्टॉल गाइड',
    pro: 'टूलबॉक्स प्रो',
    mobile: 'मोबाइल',
    home: 'होम',
  },
  search: {
    label: 'टूल खोजें',
    placeholder: (count) => `${count} टूल खोजें…`,
    placeholderFallback: 'टूल खोजें…',
    loading: 'खोज लोड हो रही है…',
    indexErrorTitle: 'खोज सूची लोड नहीं हो सकी।',
    indexErrorBefore: 'कनेक्शन जाँचें, या ',
    browseAll: 'सभी टूल देखें',
    noResults: (query) => `“${query}” से मेल खाता कोई टूल अभी नहीं मिला।`,
    browseAllArrow: 'सभी टूल देखें →',
    listLabel: 'मेल खाते टूल्स',
    navigateHint: 'से नेविगेट करें',
    openHint: 'से खोलें',
  },
  footer: {
    homeAria: 'टूलबॉक्स — होम',
    tagline: 'सरल टूल्स। बड़ी प्रोडक्टिविटी।',
    blurb:
      'मुफ़्त, प्राइवेसी-फ़र्स्ट ऑनलाइन टूल्स जो पूरी तरह आपके ब्राउज़र में चलते हैं। कोई अपलोड नहीं, कोई अकाउंट नहीं — और इंस्टॉल करने के बाद मुख्य टूल्स ऑफ़लाइन भी काम करते हैं।',
    privacyNote: 'आपकी फ़ाइलें कभी आपका डिवाइस नहीं छोड़तीं।',
    toolsHeading: 'टूल्स',
    allTools: 'सभी टूल्स →',
    categoriesHeading: 'श्रेणियाँ',
    aboutHeading: 'परिचय',
    about: 'टूलबॉक्स के बारे में',
    offlineGuide: 'ऑफ़लाइन और इंस्टॉल गाइड',
    browseAll: 'सभी टूल्स ब्राउज़ करें',
    pro: 'टूलबॉक्स प्रो',
    privacyHeading: 'प्राइवेसी और सुरक्षा',
    privacy: 'प्राइवेसी नीति',
    terms: 'उपयोग की शर्तें',
    offlineHow: 'ऑफ़लाइन कैशिंग कैसे काम करती है',
    copyright: (year) => `© ${year} Nook · Parenthesis India Tech Solutions. सभी के लिए मुफ़्त टूल्स।`,
    bottomTagline: '100% ब्राउज़र-आधारित · कोई अपलोड नहीं · ऑफ़लाइन काम करता है',
    toolsAria: 'लोकप्रिय टूल्स',
    categoriesAria: 'श्रेणियाँ',
    aboutAria: 'टूलबॉक्स के बारे में',
    privacyAria: 'प्राइवेसी और सुरक्षा',
  },
  home: {
    metaTitle: 'टूलबॉक्स — मुफ़्त प्राइवेसी-फ़र्स्ट ऑनलाइन टूल्स (ऑफ़लाइन इंस्टॉल करें)',
    metaDescription:
      '112 मुफ़्त ब्राउज़र-आधारित टूल्स — टेक्स्ट, कोड, इमेज, PDF, कैलकुलेटर, कन्वर्टर और समय के लिए। कोई अपलोड नहीं, कोई साइन-अप नहीं — टूल्स आपके डिवाइस पर ही चलते हैं और ऑफ़लाइन भी काम करते हैं।',
    heroTitleBefore: 'मुफ़्त ऑनलाइन टूल्स जो आपकी फ़ाइलें कभी ',
    heroTitleHighlight: 'अपलोड नहीं करते',
    heroTitleAfter: ' — ऑफ़लाइन भी इंस्टॉल करें',
    heroSubtitle:
      'टूलबॉक्स पूरी तरह आपके ब्राउज़र में चलता है। कोई साइन-अप नहीं, कोई सर्वर नहीं, कोई फ़ाइल अपलोड नहीं — और इंस्टॉल करने के बाद यह ऑफ़लाइन भी काम करता है।',
    browseAll: 'सभी टूल देखें',
    browseAllHref: '/hi/#categories',
    trustLine: ['100% ब्राउज़र-आधारित', 'कोई अपलोड नहीं', 'ऑफ़लाइन काम करता है', 'हमेशा मुफ़्त'],
    popularNow: 'अभी लोकप्रिय:',
    categoriesHeading: 'श्रेणी से ब्राउज़ करें',
    categoriesCount: (count) => `${count} श्रेणियाँ`,
    toolCount: (count) => `${count} टूल · ऑफ़लाइन काम करते हैं`,
    featuredHeading: 'लोकप्रिय टूल्स',
    viewAllTools: (count) => `सभी ${count} टूल देखें →`,
    whyAria: 'टूलबॉक्स ही क्यों',
    features: [
      {
        title: 'प्राइवेसी पहले',
        body: 'सारी प्रोसेसिंग आपके कंप्यूटर पर होती है। आपका डेटा कभी ब्राउज़र नहीं छोड़ता।',
      },
      {
        title: 'तुरंत नतीजे',
        body: 'कोई लोडिंग देरी नहीं, नेटवर्क का इंतज़ार नहीं, सर्वर की कतार नहीं।',
      },
      {
        title: 'इंस्टॉल करें और ऑफ़लाइन चलाएँ',
        body: 'PWA के रूप में इंस्टॉल करने के बाद बिना इंटरनेट कनेक्शन के भी पूरी तरह काम करता है।',
      },
    ],
    proseHeading: 'रोज़मर्रा के टूल्स के लिए वेब का एक शांत कोना',
    prose: [
      'ज़्यादातर मुफ़्त ऑनलाइन टूल्स आपसे कोई फ़ाइल ऐसे सर्वर पर अपलोड करवाते हैं जिसके बारे में आप कुछ नहीं जानते। टूलबॉक्स उल्टा रास्ता चुनता है: हर टूल एक स्टैटिक पेज है जो JavaScript, Web Crypto API और Canvas की मदद से पूरी तरह आपके ब्राउज़र में चलता है — इसलिए दस्तावेज़, फ़ोटो, टोकन और आँकड़े कभी आपका डिवाइस नहीं छोड़ते। शब्द गिनें, JSON फ़ॉर्मेट करें, इमेज कंप्रेस करें, GST और EMI निकालें, या बिना किसी साइन-अप और शुल्क के QR कोड बनाएँ।',
      'क्योंकि पेज पहले से रेंडर होकर सर्विस वर्कर में कैश रहते हैं, टूलबॉक्स तेज़ है और Progressive Web App के रूप में इंस्टॉल करने पर ऑफ़लाइन भी चलता है। यह बिना किसी आम समझौते के मुफ़्त ऑनलाइन टूलिंग है — प्राइवेसी, रफ़्तार और ऑफ़लाइन पहुँच, सब एक जगह, डेस्कटॉप और मोबाइल दोनों पर।',
    ],
  },
  hub: {
    home: 'होम',
    tools: 'टूल्स',
    toolCountLine: (count) => `${count} मुफ़्त टूल · ऑफ़लाइन काम करते हैं · कुछ भी अपलोड नहीं होता`,
    interfaceNote: 'टूल का इंटरफ़ेस फ़िलहाल अंग्रेज़ी में उपलब्ध है।',
    exploreOther: 'अन्य श्रेणियाँ देखें',
    allTools: 'सभी टूल्स →',
    allToolsHref: '/hi/#categories',
    popularIn: (name) => `${name} में लोकप्रिय`,
    metaDescription: (count, _name, tagline) =>
      `${count} मुफ़्त टूल्स जो पूरी तरह आपके ब्राउज़र में चलते हैं — कोई अपलोड नहीं, कोई साइन-अप नहीं, ऑफ़लाइन भी। ${tagline}`.slice(0, 160),
    metaTitle: (name, count) => `${name} — ${count} मुफ़्त ऑनलाइन टूल्स | Toolbox`,
  },
  personal: {
    pinnedHeading: 'पिन किए गए टूल्स',
    recentHeading: 'हाल में इस्तेमाल किए गए टूल्स',
    clearHistory: 'इतिहास साफ़ करें',
    pinTool: (name) => `${name} पिन करें`,
    unpinTool: (name) => `${name} अनपिन करें`,
    pinLabel: 'टूल पिन करें',
    pinnedLabel: 'पिन किया गया',
    unpinLabel: 'टूल अनपिन करें',
  },
  install: {
    promptAria: 'टूलबॉक्स ऐप इंस्टॉल करें',
    headerCta: 'ऐप इंस्टॉल करें',
    heroCta: 'टूलबॉक्स इंस्टॉल करें',
    linkTitle: 'अपने डिवाइस पर टूलबॉक्स इंस्टॉल करने का तरीका',
    promptTitle: 'टूलबॉक्स इंस्टॉल करें',
    promptBody: 'एक टैप में एक्सेस और ऑफ़लाइन टूल्स के लिए ऐप को अपने डिवाइस पर जोड़ें।',
    installBtn: 'इंस्टॉल करें',
    notNow: 'अभी नहीं',
    iosTitle: 'टूलबॉक्स को होम स्क्रीन पर जोड़ें',
    iosBeforeShare: 'Safari में ',
    iosShareLabel: 'Share',
    iosBetween: ' बटन पर टैप करें, फिर ',
    iosAddLabel: 'Add to Home Screen',
    iosAfter: ' चुनें।',
    dismissIos: 'इंस्टॉल सुझाव हटाएँ',
  },
  offlineIndicator: 'ऑफ़लाइन — टूल्स अभी भी काम करते हैं',
  sw: {
    updateAvailable: 'नया वर्शन उपलब्ध है',
    refresh: 'रिफ़्रेश करें',
    dismissUpdate: 'अपडेट सूचना हटाएँ',
    offlineReady: 'टूलबॉक्स अब ऑफ़लाइन काम करने के लिए तैयार है',
    dismissOffline: 'ऑफ़लाइन सूचना हटाएँ',
  },
  banner: {
    advertisement: 'विज्ञापन',
    sponsored: 'प्रायोजित',
    ariaLabel:
      'विज्ञापन: वेब का एक शांत कोना — गहरे पढ़ने, चिंतन और ध्यान भरे स्थानों के लिए। nook.parenthesis.in पर जाएँ (नए टैब में खुलता है)',
    imgAlt:
      'वेब का एक शांत कोना — गहरे पढ़ने, चिंतन और ध्यान भरे स्थानों के लिए। nook.parenthesis.in पर जाएँ।',
  },
  notFound: {
    title: 'यह पेज नहीं मिला',
    body: 'हो सकता है लिंक पुराना या गलत हो। टूलबॉक्स का हर टूल एक स्थायी पते पर रहता है — इसके बजाय टूल सूची से शुरू करें।',
    browseAll: 'सभी टूल देखें',
    home: 'होमपेज पर जाएँ',
  },
};

export const DICTIONARIES: Record<Locale, Dictionary> = { en, hi };

export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale] ?? DICTIONARIES.en;
}

/** Convenience helpers used by components that already know the locale. */
export function t(locale: Locale): Dictionary {
  return getDictionary(locale);
}
