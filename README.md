# Toolbox

**Free, privacy-first online tools that never upload your files — installable, offline-capable, and built for organic search.**

Toolbox is a static-first utility platform. Every tool runs entirely in the browser (JavaScript, Web Crypto, Canvas, Web Workers), the site is exported as plain HTML/CSS/JS, and it ships as a Progressive Web App. There is no backend, no database and no file upload anywhere.

- **72 tools live (Phase 1 + Phase 2):** Text (14), Developer (17), Image (10), PDF (5), Calculators (14), Converters (8), Generators (4) — 40 from Phase 1 and 32 from Phase 2. Files and Date & Time remain as the two Phase 3 hubs.
- **Stack:** Next.js 15 (`output: 'export'`) · TypeScript (strict) · Tailwind CSS 3 · hand-rolled service worker · Vitest · Playwright · pdf-lib + pdf.js (PDF) · js-yaml · exifr · qrcode · marked · PapaParse · browser-image-compression
- **Hosting target:** Cloudflare Pages (GitHub as source of truth), with `_headers` / `_redirects`

### Phase 2 inventory (32 tools, branch `phase-2`)

| Group | Tools |
| --- | --- |
| Converters (8 — new hub) | Length, Weight, Temperature, Area, Volume, Speed, Time, Data Storage |
| Calculators (6) | Simple Interest, Profit and Loss, Ratio, Average, Tip, Date Difference |
| Image (4) | Blur Image, Rotate Image, Image Metadata Viewer, Favicon Generator |
| PDF (5 — new hub) | Merge PDF, Split PDF, Rotate PDF, PDF Page Extractor, Images to PDF Converter |
| Text (4) | Diff Checker, Word Frequency Counter, Remove Line Breaks, Morse Code Translator |
| Developer (5) | HTML Entity Encoder & Decoder, YAML to JSON, JSON to TypeScript, HMAC Generator, URL Parser |

> The PRD's Phase 2 summary names the PDF, calculator, image and converter tools explicitly and leaves "remaining text/developer tools" open; the nine text/developer tools above are the selection made for this branch (they avoid everything the PRD reserves for Phase 3, e.g. CSS/XML/HTML/SQL formatters and file utilities).

---

## Quick start

```bash
npm install
npm run dev          # local dev server (service worker is disabled in dev)
npm run build        # validate → next build → post-build PWA gate (generates out/sw.js)
npm run preview      # serve out/ at http://localhost:4173 (no cache headers for sw.js)
npm test             # Vitest: tool logic, colour utils, registry/SEO lint, search
npm run test:pwa     # Playwright against out/: manifest, SW, offline tools, update flow, SEO HTML
npm run test:basepath # builds with NEXT_PUBLIC_BASE_PATH=/toolbox, serves under /toolbox/ and checks the GitHub Pages project-site shape
```

| Script | What it does |
| --- | --- |
| `npm run validate` | Build-time SEO/content gate over the whole registry (`scripts/validate.ts`) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run assets` | Regenerates icons, shortcut icons, OG images, screenshots and `favicon.svg` into `public/` |
| `npm run build` | `prebuild` runs validation; then `scripts/build.ts` (clean `next build` with one automatic clean retry — Next 15's static export occasionally aborts on a transient prerender invariant, e.g. `no direct app page entry found for /about`) and `scripts/postbuild.ts` |
| `npm run preview` | Zero-dependency static server for `out/` with production-like cache headers (gzip, no-cache for `sw.js`) |
| `tsx scripts/generate-search-index.ts` | Regenerates `public/search-index.json` from the registry (run automatically by `dev` and `prebuild`) |
| `npm run test:basepath` | Builds with `NEXT_PUBLIC_BASE_PATH=/toolbox`, serves under `/toolbox/` and runs browser checks for URLs, manifest, SW scope and offline; restores the root build afterwards |

> **Set your domain before deploying:** `NEXT_PUBLIC_SITE_URL=https://your-domain.com npm run build`.
> It defaults to the placeholder `https://toolbox.example`, which is used for canonicals, sitemap, robots.txt, llms.txt and structured data.
>
> **Sub-path deployments (GitHub Pages project sites):** set `NEXT_PUBLIC_BASE_PATH=/<repo>` together with `NEXT_PUBLIC_SITE_URL=https://<owner>.github.io/<repo>`. `next.config.mjs` passes the base path to Next (`basePath`), and `withBase()` in `src/lib/site.ts` prefixes every hand-written URL (manifest, service worker + scope, banner, search index, pdf.js worker, robots). The GitHub Pages workflow does this automatically.

---

## Project layout

```
src/
├── app/                       # App Router pages (all statically exported)
│   ├── layout.tsx             # Metadata defaults, header/footer, install + SW managers
│   ├── page.tsx               # Homepage (hero, search, categories, featured tools, prose)
│   ├── tools/page.tsx         # /tools/ explorer
│   ├── tools/[category]/      # Category hubs
│   ├── tools/[category]/[tool]/  # Generic tool page → ToolLayout
│   ├── about|privacy|terms|offline/
│   ├── sitemap.ts, robots.ts, llms.txt/route.ts
├── components/
│   ├── ToolLayout.tsx         # Page template + 4 JSON-LD blocks + below-fold ad slot
│   ├── tool-ui.tsx            # Shared client primitives for all tool UIs
│   ├── Header.tsx, Footer.tsx, BannerAd.tsx  # Light theme chrome + banner ad (every page)
│   ├── ToolSearch.tsx, ToolsExplorer.tsx    # Header typeahead + /tools/ explorer
│   ├── InstallPrompt.tsx, InstallButton.tsx, ServiceWorkerManager.tsx, OfflineIndicator.tsx
├── content/
│   ├── registry.tsx           # slug → lazily-loaded tool UI (one chunk per tool)
│   └── tools/{slug}.tsx       # 72 client-side tool interfaces (40 Phase 1 + 32 Phase 2)
├── lib/
│   ├── registry/              # ★ Single source of truth: metadata + copy for every tool
│   ├── validate-registry.ts   # SEO/content rules (used by the build gate and Vitest)
│   ├── seo.ts                 # Titles, metadata builders, JSON-LD builders
│   ├── categories.ts, site.ts, search.ts, color.ts, utils.ts
│   ├── pwa.ts, use-pwa.ts, analytics.ts
├── tools/{category}/{tool}.ts # Pure, unit-tested logic (no React, no DOM)
public/
├── _headers, _redirects, offline.html, favicon.svg   # manifest is generated: src/app/manifest.ts
├── search-index.json         # Generated registry index for the header search (fetched on demand)
├── pdf.worker.min.mjs        # pdf.js worker (synced from pdfjs-dist at build time)
├── banners/                   # Banner creatives on every page: desktop 1009×260 + mobile poster 1176×864 (.webp + .png, uncropped)
├── icons/, og/, screenshots/  # Generated by `npm run assets`
scripts/
├── validate.ts                # SEO + registry gate (prebuild)
├── generate-search-index.ts   # Writes public/search-index.json
├── build.ts                   # Clean `next build` with one automatic retry + vendor sync
├── postbuild.ts               # Precache manifest, sw.js generation, precache budget, PWA release gate
├── sw-template.js             # Service worker source
├── generate-images.ts         # sharp-based icon/OG/screenshot generator
├── serve.ts                   # Static preview server for out/
tests/
├── unit/                      # registry, SEO builders, search
├── pwa.spec.ts                # Playwright: manifest, SW, offline tools, install UX, update flow
├── seo.spec.ts                # Playwright: static HTML, metadata, JSON-LD, ad-slot placement, sitemap, robots, llms.txt
├── tools.spec.ts              # Playwright: mobile mount smoke test for all 72 tool UIs
├── search.spec.ts             # Playwright: header typeahead + /tools/ explorer
├── banner.spec.ts             # Playwright: responsive banner creatives per breakpoint
└── phase2.spec.ts             # Playwright: real-file QA for PDF/image tools + Phase 2 spot checks
```

---

## Theme & banner ad

**Theme:** light and minimal with an indigo accent (`brand-600 #4f46e5`): white surfaces, thin `slate-200` borders, slate text, compact 8 px-radius buttons.

- **Header:** logo left · search centred (compact typeahead with keyboard navigation, reads `/?q=`) · **Install app** button + **Tools** link right; search moves to a second row on mobile. `Install app` / `Install Toolbox` open the native prompt when available, otherwise link to `/offline/`, and disappear when running standalone.
- **Homepage:** light centred hero (H1, sub-line, Install + Browse buttons, trust line, “Popular right now” pills) → **Browse by category** grid showing all nine fixed hubs (seven live with real tool counts; Files and Date & Time marked *Coming soon*)) → **Popular tools** → trust row (Private by design · Instant · Installable and offline) → short prose block.
- **Footer:** light, five columns (brand, Tools, Categories, About, Privacy & security).

**Banner ad** — `src/components/BannerAd.tsx` renders the supplied **“A quieter corner of the web”** creatives — a wide banner for larger screens and a tall poster for phones — on **every page**, in one clearly labelled slot (`data-ad-slot="leaderboard"`, `data-ad-creative="quieter-corner"`, `aria-label="Advertisement"`, “Advertisement / Sponsored” caption):

| Page | Position |
| --- | --- |
| Homepage | Under the “Popular tools” heading, below the category grid (below the fold) |
| Category hubs (5) | Below the tool grid |
| `/tools/` index | Below the tool grid |
| Tool pages (40) | Strictly below the fold, **after the FAQ and Related tools** — never above the tool UI |
| About, Privacy, Terms, Offline | Beneath the page content (inside the article column) |
| 404 page | Beneath the message |

**Creative & delivery (different asset per breakpoint, nothing cropped):** `<picture>` serves the **wide 1009 × 260 banner** from 640 px up (`quieter-corner-desktop.webp`, 25 KB, with a 114 KB PNG fallback) and the **full 1176 × 864 poster** on phones below 640 px (`media="(max-width: 639px)"` → `quieter-corner-mobile.webp`, 58 KB, with a 467 KB PNG fallback). Each asset is shown whole at its own natural aspect ratio — `aspect-[1176/864] sm:aspect-[1009/260]` reserves the exact box before the image loads, so CLS stays at 0 and no artwork is ever stretched or cropped (`object-fit` is never `cover`). The image is `loading="lazy" decoding="async"`. Both WebP files are precached by the service worker, so the right creative renders offline too, including on `/offline/`.

**Privacy:** the banner is a plain server-rendered link to `https://nook.parenthesis.in/` (`target="_blank" rel="noopener noreferrer"`) with descriptive `alt` text — no ad script, tracker or cookie, and no access to tool input or results (documented in the privacy policy, §5). Selecting it opens the advertiser’s website in a new tab, where its own privacy policy applies.

**To swap or sell it:** replace the four files in `public/banners/` (`quieter-corner-desktop.webp/.png` 1009 × 260, `quieter-corner-mobile.webp/.png` 1176 × 864) and update `href`, `alt`, `DESKTOP` dimensions and the aspect-ratio classes in `BannerAd.tsx` (mirror them in `public/offline.html`) — or, for a third-party ad network, paste its snippet inside the element carrying `data-ad-slot`, keep the reserved aspect-ratio (CLS stays at 0), and allow the network’s origins in the CSP in `public/_headers` (`script-src`, `connect-src`, `frame-src`, `img-src`). Automated tests assert that every page (homepage, 7 hubs, `/tools/`, all 72 tool pages, about, privacy, terms, offline and 404) has exactly one banner slot, that tool-page banners come after the FAQ and related tools, and that the creative markup is present (phone poster source below 640 px, wide banner source above, PNG fallback, lazy loading, no `object-cover`, alt text, `noopener noreferrer` link). `tests/banner.spec.ts` checks the real breakpoint swap in a browser: 1009 × 260 wide banner on desktop, 1176 × 864 poster on mobile, and that resizing across 640 px swaps both the asset and the reserved box.

---

## How a tool is defined

Adding a tool touches exactly three places (SEO, routing, sitemap, schema, related links, PWA precache and search all derive from the registry):

1. **Pure logic** — `src/tools/{category}/{tool}.ts` + `src/tools/{category}/{tool}.test.ts`
2. **Registry entry + copy** — one `ToolEntry` in the matching module under `src/lib/registry/`
3. **Tool UI** — `src/content/tools/{slug}.tsx` (default export, `'use client'`, built from `@/components/tool-ui`) and one line in `src/content/registry.tsx`

Then run `npm run assets` (to add the OG image) and `npm run build`.

### Registry rules enforced at build time (`scripts/validate.ts`)

| Rule | Threshold |
| --- | --- |
| `title` | ≤ 60 chars, generated via `buildToolTitle()`, contains `primaryKeyword` |
| `description` | 140–160 chars, contains `primaryKeyword`, unique |
| `faq` | 5–8 unique Q&As, answers ≥ 40 chars |
| `howTo` | 3–6 steps · `features` 4–8 bullets |
| `related` | 3–6 existing slugs, never self, no orphans (every tool has an inbound related link) |
| Prose (`intro + about`) | ≥ 180 words (target 220–280) |
| Total page copy | ≥ 420 words (target 500–650) |
| Duplicate sentences | No 9+ word sentence on more than 3 tool pages |
| Offline | Every Phase 1 tool must set `offlineCapable: true` |
| Files | UI file exists for every slug; pure logic has tests |

---

## SEO architecture

- **Metadata** (`lib/seo.ts`): per-tool titles follow `{Name} — Free Online {Category} Tool | Toolbox` with automatic shorter fallbacks (`— Free {Category} Tool`, `— Free Online Tool`) so every title stays ≤ 60 chars. Canonical URLs are always absolute, trailing-slash paths.
- **Structured data** (`ToolLayout`): four JSON-LD blocks per tool page — `SoftwareApplication` (free offer, feature list), `FAQPage`, `HowTo`, `BreadcrumbList`. Category hubs emit `CollectionPage` + `ItemList` + `BreadcrumbList`; the homepage emits `WebSite` (with `SearchAction` → `/?q=`) + `Organization`; `/tools/` emits a `CollectionPage`.
- **Static HTML**: all copy, FAQs, how-to steps, related links and schema are in the exported HTML. Only the interactive tool interface hydrates on the client (one lazy chunk per tool).
- **Sitemap** (`app/sitemap.ts`): homepage, `/tools/`, active hubs, all tools, `/about/`, `/privacy/`. Excludes `/terms/`, `/404.html`, `/offline/`.
- **robots.txt** (`app/robots.ts`): allow all, disallow `/404.html`, declares the sitemap.
- **llms.txt** (`app/llms.txt/route.ts`): plain-text index of every tool with canonical URL + description.
- **OG images**: a unique 1200×630 card per tool, per category hub and a default, generated from the registry with `sharp`.
- **Search**: `/?q=` pre-fills the header typeahead (matches the `SearchAction` template); `/tools/?q=` pre-fills the explorer. The typeahead reads a registry-generated `/search-index.json` (72 slim summaries, ~28 KB) fetched when the browser is idle or on first use and precached once by the service worker — instead of embedding the tool list in every page's HTML (~0.7 MB of gzip saved across the precache).

---

## PWA architecture

| File | Role |
| --- | --- |
| `src/app/manifest.ts` → `/manifest.webmanifest` | Generated at build time: `id`/`start_url: /?source=pwa`, `scope: /` (all prefixed with `NEXT_PUBLIC_BASE_PATH` on sub-path deployments), standalone + display_override, 9 icon sizes + maskable, wide/narrow screenshots, 3 app shortcuts |
| `scripts/sw-template.js` | Service worker source (precache, runtime strategies, offline fallback, update flow, cache pruning) |
| `scripts/postbuild.ts` | Builds the precache manifest, writes `out/sw.js`, enforces the 3 MB budget, validates the release gate, writes `out/precache-report.json` |
| `src/app/layout.tsx` + `ServiceWorkerManager.tsx` | Registers `/sw.js` in production, shows "ready to work offline" once, drives the update toast |
| `InstallPrompt.tsx` / `InstallButton.tsx` / `lib/pwa.ts` | Deferred `beforeinstallprompt`, dismissible banner (homepage after a delay; tool pages once after first successful tool use), one-time iOS Share-sheet hint, hidden in standalone |
| `OfflineIndicator.tsx` | Sticky "Offline — tools still work" bar when `navigator.onLine === false` |

### Precache manifest (generated from the registry)

| Bucket | Contents | Cache | Strategy |
| --- | --- | --- | --- |
| Shell | `/`, `/tools/`, `/offline/`, `/offline.html`, `/search-index.json` | `toolbox-shell-<v>` | Precached on install |
| Pages | All 72 published tool pages + 7 category hubs | `toolbox-pages-<v>` | Precached; navigations are network-first with runtime caching, falling back to cache, then `/offline/` |
| Static | Every `/_next/static` CSS/JS file referenced by those pages **plus every tool's UI chunk** (from `.next/react-loadable-manifest.json`) | `toolbox-static-<v>` | Precached; cache-first, immutable |
| Heavy libs | `marked`, `dompurify`, `qrcode`, `papaparse`, `browser-image-compression` chunks | `toolbox-chunks-<v>` | Stale-while-revalidate, cached on first use |
| Images | Core icons + favicon + both banner WebP creatives, wide and tall (and any image viewed at runtime) | `toolbox-img-<v>` | Cache-first |

- **Budget:** the post-build gate fails if precache **transfer size (gzip)** exceeds 3 MB — this is what the browser downloads at install. Stored (decoded) size is reported alongside it in `out/precache-report.json`; the manifest itself is public too.
- **No-cache for `/sw.js` and `/manifest.webmanifest`** is set in `public/_headers` (Cloudflare Pages) and mirrored by `scripts/serve.ts`.

### Offline behaviour

- Converters, calculators, text and developer tools (Phase 1 + Phase 2), password/random/palette generators: **work offline immediately after install** — HTML *and* the tool's UI chunk are precached.
- Tools backed by lazily imported libraries — QR generator, Markdown previewer, JSON↔CSV, all image tools (Phase 1 + 2), all five PDF tools (pdf-lib / pdf.js), YAML→JSON (js-yaml) and the Image Metadata Viewer (exifr): **work offline after first use** of that tool — the heavy chunks are runtime-cached on first use, and the pdf.js worker (`/pdf.worker.min.mjs`) is cached the same way.
- Header search keeps working offline: its slim index (`/search-index.json`) is precached once with the shell.
- Unvisited uncached pages: navigation falls back to `/offline/` (precached) with links to cached tools.

### Update flow

1. Deploy publishes new hashed assets and a new `sw.js` (version = content hash of the precache set).
2. Browser fetches `sw.js` (no-cache), installs the new worker; it **waits** (no `skipWaiting` on install).
3. `ServiceWorkerManager` detects a waiting worker while the page is controlled → shows a non-blocking **"New version available — Refresh"** toast. Nothing reloads mid-use.
4. Clicking **Refresh** posts `{ type: 'SKIP_WAITING' }`; on `controllerchange` the page reloads once. On activate, every `toolbox-*` cache not belonging to the current version is deleted, and clients are claimed.
5. `sw_updated` analytics event fires after the reload.

---

## Privacy & security

- No uploads, no accounts, no server. All processing happens in the tab; working data is never written to storage.
- `public/_headers`: CSP, COOP `same-origin`, COEP `require-corp`, `nosniff`, HSTS, Referrer-Policy, Permissions-Policy, `X-Frame-Options: DENY`.
- Tool UIs never load third-party scripts; every library is bundled locally.
- Analytics facade (`lib/analytics.ts`): event names + coarse properties only (never input, file names, file contents or raw search queries). Forwards to `window.plausible` or `window.toolboxAnalytics.track` if present; otherwise buffers the last 50 events in `sessionStorage` for local QA. Wire your provider in `layout.tsx` if desired (update CSP `script-src`/`connect-src` accordingly).
- Local storage keys are documented in `/privacy/`.

### Notes where the implementation differs from the PRD text

| PRD | Implementation | Why |
| --- | --- | --- |
| CSP `script-src 'self' 'wasm-unsafe-eval'` | `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'` | Next.js static export embeds per-page inline hydration/flight scripts; per-page hashes cannot be expressed in static `_headers`. Scripts are still restricted to this origin (no third-party script origins). |
| `self.skipWaiting()` on install + "new version available" toast | New workers wait; `SKIP_WAITING` is sent only when the user clicks Refresh; first install activates immediately and claims clients | Required for a real "new version available" prompt; avoids force-reloads mid-tool-use. |
| Tool UI chunks are only runtime-cached | Tool UI chunks are precached; only heavy libraries (`marked`, `dompurify`, `qrcode`, `papaparse`, `browser-image-compression`) are runtime-cached on first use | Makes the PRD's "100% offline after install" true for text/dev/calc/generator tools while keeping the image/QR/Markdown/CSV tools "offline after first use". |
| "Precache ≤ 3 MB" | Gate measures gzip transfer size of precache entries (≤ 3 MB); stored size is reported too (reference build: ≈ 2.22 MB gzip transfer, ≈ 12.3 MB stored) | Next.js app-router HTML embeds the RSC payload (~130 KB raw, ~23 KB gzip per tool page). Transfer size is what the budget protects (install speed); both numbers are in `precache-report.json`. |
| Category width in titles | `buildToolTitle()` falls back to shorter templates for long names | Keeps every tool title ≤ 60 chars while preserving the brand and primary keyword. |
| Ads / Pro licence | Pro licence not implemented. Advertising is a single house banner (the supplied creative) on every page, rendered as a plain image link with no ad-network script; tool pages show it only below the fold, after the FAQ and related tools | Keeps CSP strict and the privacy claim intact; the slot is ready for a network snippet (see “Theme & banner ad”) |

---

## Testing

- **Vitest** (`npm test`) — **1,430 tests in 76 files**: every tool's pure logic (Phase 1 + Phase 2), colour helpers, search ranking, SEO builders, and the full registry/SEO/content lint (`tests/unit/registry.test.ts`, now covering all 72 tools).
- **Playwright** (`npm run test:pwa`, requires `npm run build` first) — **185 tests in 7 specs**:
  - manifest validity, declared icon/screenshot/shortcut existence and no-cache headers
  - service worker registration, cache buckets and precache contents
  - **offline (8 tools sampled with the network disabled):** Word Counter, Character Counter, JSON Formatter, Base64 Encoder & Decoder, GST Calculator and Password Generator (precached, work after install) plus QR Code Generator and Markdown Previewer (warmed online once, then reloaded offline — "offline after first use")
  - **install UX:** homepage banner appears after a delay and never returns once dismissed; tool-page banner waits for the first successful tool use; standalone mode hides all install UI; iOS Safari shows the one-time Share-sheet hint (headless Chromium has no real `beforeinstallprompt`, so the test dispatches a faithful stub)
  - update flow: simulate a new deploy (`out/sw.js` with a new version) → toast → Refresh → new caches, old caches pruned
  - static-HTML SEO for every one of the 72 published tool pages, the 7 hubs, sitemap, robots.txt, llms.txt and 404 — including banner placement (exactly one per page — homepage, hubs, `/tools/`, all 72 tool pages, about, privacy, terms, offline and 404; tool-page banners come after the FAQ and related tools) and the creative markup (phone poster + desktop wide sources, PNG fallback, lazy loading, alt text, `noopener noreferrer` link, all assets served as images)
  - mount smoke test for all 72 tool UIs at a 390 px viewport (lazy chunk loads, no horizontal overflow, zero console/page errors)
  - **Phase 2 file QA (`tests/phase2.spec.ts`):** real PDFs and images pushed through the browser tools — Merge PDF (3 pages out), Split PDF (one file per range), Rotate PDF (only the selected page turned 90°), PDF Page Extractor (typed page order kept), Images→PDF (two pages, A4 orientation per image), Blur/Rotate Image (output pixels checked with sharp), Image Metadata Viewer, Favicon Generator (valid ZIP containing all six icons) plus converter, calculator, text and developer spot checks
  - header typeahead (keyboard navigation, Escape, no-results fallback, `/?q=` prefill, mobile search row) and the `/tools/` explorer (search + category chips)
  - offline search: `/search-index.json` is precached and the header typeahead returns results with the network disabled
  - **sub-path QA (`scripts/qa-basepath.ts`, `npm run test:basepath`):** builds `NEXT_PUBLIC_BASE_PATH=/toolbox` + `NEXT_PUBLIC_SITE_URL=https://example.github.io/toolbox`, serves it under `/toolbox/` and verifies 404 outside the base, prefixed manifest/canonical/OG/sitemap/robots/llms.txt, internal links, banner, header search, pdf.js worker, service-worker scope `/toolbox/`, precache keys and offline tool use — this is the shape deployed to GitHub Pages
- **CI** (`.github/workflows/ci.yml`): validate → typecheck → unit tests → build (+ PWA gate) → Playwright.
  - The GitHub repository `parenthesis-in/toolbox` uses the **SHA-256 object format**, and `actions/checkout@v4` initialises a SHA-1 repo that cannot fetch from it (`couldn't find remote ref <sha>`). Both workflows therefore do a small manual checkout (`git init --object-format=sha256` → `git fetch origin "${GITHUB_REF}"` → `git checkout FETCH_HEAD`) instead of `actions/checkout`. If you prefer stock tooling (or a host that only clones SHA-1), recreate the GitHub repo without SHA-256 and switch back to `actions/checkout@v4`.

### Reference Lighthouse audit (local production-like preview)

`npm run build && npm run preview`, then Lighthouse 11 with mobile defaults against the exported `out/` (the preview server gzips text responses just like Cloudflare does):

| Page | Performance | Accessibility | Best Practices | SEO | PWA | LCP | CLS | TBT |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Homepage `/` (72 tools, full banner below the fold) | 99 | 100 | 100 | 100 | 100 | 2.2 s | 0 | 0 ms |
| PDF Merge (Phase 2 tool) | 98 | 100 | 100 | 100 | 100 | 2.3 s | 0.013 | 0 ms |
| Converters hub (Phase 2) | 99 | 100 | 100 | 100 | 100 | 2.3 s | 0 | 0 ms |

Lighthouse's PWA category confirms installability (installable manifest, maskable icon, splash screen, themed omnibox, viewport, content width); the offline and update behaviour is covered by the Playwright tests below. Scores vary with hardware and throttling — re-run after deploying behind Cloudflare.

---

## Deployment

### Cloudflare Pages (recommended)

1. Connect the repository; framework preset **None** (or Next.js static HTML export).
2. Build command: `npm run build` · Output directory: `out` · Node 22.
3. Environment variable: `NEXT_PUBLIC_SITE_URL=https://your-domain.com` (Cloudflare Pages serves from the domain root — leave `NEXT_PUBLIC_BASE_PATH` unset).
4. `out/_headers` and `out/_redirects` are deployed automatically (CSP, COOP/COEP, no-cache for `/sw.js` + `/manifest.webmanifest`, immutable `/_next/static/*`).
5. Add Cloudflare cache rules as a belt-and-braces layer (PRD §15.4): bypass cache for `/sw.js` and `/manifest.webmanifest`; long TTL for `/_next/static/*`, `/icons/*`, `/og/*`, `/screenshots/*`; 5 min + SWR for HTML; 1 hour for `sitemap.xml`, `robots.txt`, `llms.txt`.
6. After the first deploy, verify `curl -I https://your-domain.com/sw.js` returns `Cache-Control: no-cache`, then submit `/sitemap.xml` in Google Search Console and Bing Webmaster Tools.

### GitHub Pages (deploy workflow: `.github/workflows/deploy-pages.yml`)

The **Deploy to GitHub Pages** workflow builds the static export and publishes `out/` as a Pages artifact (`actions/configure-pages`, `actions/upload-pages-artifact@v3`, `actions/deploy-pages@v4`). It runs on every push to `main` and on demand (**Actions → Deploy to GitHub Pages → Run workflow**). It performs the same SHA-256 checkout as CI and ships `out/.nojekyll` (plus `out/CNAME` when a custom domain is configured).

**Deployment target — resolved automatically**

| Repository / settings | Served at | `NEXT_PUBLIC_SITE_URL` | `NEXT_PUBLIC_BASE_PATH` |
| --- | --- | --- | --- |
| Project site (default, e.g. `parenthesis-in/toolbox`) | `https://parenthesis-in.github.io/toolbox/` | `https://parenthesis-in.github.io/toolbox` | `/toolbox` |
| Custom domain (`PAGES_CUSTOM_DOMAIN` variable set) | `https://<domain>/` | `https://<domain>` | *(empty)* |
| `<owner>.github.io` repository | `https://<owner>.github.io/` | `https://<owner>.github.io` | *(empty)* |

**One-time setup**

1. Settings → **Pages** → Build and deployment → Source: **GitHub Actions** (the workflow also tries to enable this itself through `configure-pages` with `enablement: true`; if the token is not allowed to, the job stops with a message pointing here).
2. Push to `main` (or run the workflow manually). With no further configuration the site deploys to `https://parenthesis-in.github.io/toolbox/`.
3. Optional custom domain: add the repository variable **`PAGES_CUSTOM_DOMAIN`** (Settings → Secrets and variables → Actions → Variables), e.g. `toolbox.example.com`, and add the same domain in Settings → Pages → Custom domain (DNS `CNAME` → `parenthesis-in.github.io`, Enforce HTTPS). The workflow then builds with root URLs and writes `out/CNAME`.

**How sub-path deployments work (`NEXT_PUBLIC_BASE_PATH=/toolbox`)**

- `next.config.mjs` sets Next's `basePath`, so routes, `next/link` hrefs, the router and `/_next/static/*` assets are prefixed automatically.
- `withBase()` (`src/lib/site.ts`) prefixes everything Next does not rewrite: the generated manifest (`src/app/manifest.ts` → `start_url: /toolbox/?source=pwa`, `scope: /toolbox/`, icons/screenshots/shortcuts), banner image sources, the header search index fetch, the pdf.js worker URL, the service-worker URL/scope (`/toolbox/sw.js`, scope `/toolbox/`) and `robots.txt`'s disallow entry.
- Metadata canonicals, Open Graph/Twitter images and icons use `absUrl()`, and `NEXT_PUBLIC_SITE_URL` includes the sub-path — so sitemap, `llms.txt` and JSON-LD all carry `/toolbox/…`.
- `scripts/postbuild.ts` prefixes every precache URL, passes `BASE` into the service worker (so `/toolbox/offline/`, `/toolbox/search-index.json`, `/_next/static` detection and scope checks work), validates the prefixed manifest, and rewrites the links inside the static `offline.html` fallback.
- `scripts/serve.ts` emulates the sub-path locally with `SERVE_BASE_PATH=/toolbox`, which is what `npm run test:basepath` uses; CI runs that check after the regular Playwright suite.

**Notes**

- GitHub Pages cannot send the `_headers` file (CSP, COOP/COEP, no-cache for `/sw.js` + `/manifest.webmanifest`). To keep the same headers and cache rules, put Cloudflare in front of the Pages domain (proxied DNS record, SSL **Full (strict)**) and use **Transform Rules** to inject the header block from `public/_headers` plus **Cache Rules** to bypass `/sw.js` and `/manifest.webmanifest` — **bypassing `/sw.js` is mandatory, a cached service worker silently breaks updates**. Under the project-site URL the same files live at `/toolbox/sw.js` and `/toolbox/manifest.webmanifest`.
- The deploy workflow rebuilds the site itself (validate + build + PWA gate); the separate **CI** workflow runs the typecheck, unit tests, 185 Playwright tests and the base-path check on every push.
- GitHub Pages has a soft 1 GB site limit and a 100 GB/month soft bandwidth limit; the exported `out/` is ~20 MB (plus cached OG images) and cache hits keep bandwidth low.

### Post-deploy checklist (PWA release gate)

- [ ] `npm run build` passes (validate + PWA gate)
- [ ] `npm run test:pwa` passes
- [ ] `curl -I /sw.js` → `Cache-Control: no-cache`; manifest → `no-cache`
- [ ] Lighthouse: installable, offline works, PWA checks pass
- [ ] Install once (Chrome/Edge/Android), disable network, open a tool → works
- [ ] Install banner appears once, dismissible, hidden in standalone; iOS hint works in Safari
- [ ] Rich Results Test passes for a tool page (SoftwareApplication, FAQ, HowTo, Breadcrumbs)
- [ ] `/sitemap.xml`, `/robots.txt`, `/llms.txt` resolve

---

## Roadmap

- **Phase 1 ✅:** 40 tools — text (10), developer (12), image (6), calculators (8), generators (4).
- **Phase 2 ✅ (branch `phase-2`):** 32 tools — 8 converters, 6 calculators, 4 image tools, 5 PDF tools, 4 text tools and 5 developer tools; activates the **PDF** and **Converters** hubs (see the Phase 2 inventory above). **72 tools live.**
- **Phase 3 (next):** advanced PDF (PDF→Images, Page Counter, Metadata Viewer), remaining converters (Pressure, Energy, Power, Frequency), date/time tools + the Date & Time hub, CSS generators (Box Shadow, Border Radius, Gradient), Barcode, XML/HTML/CSS/JS/SQL formatters, file utilities (Size Converter, Extension Lookup, MIME Lookup, JSON/XML/CSV Viewer, MD↔HTML) + the Files hub.
- **Phase 4:** share target + file handlers, i18n (Hindi), content refresh, monetization (ads on hubs only / one-time Pro).

Phase 3 tools only need the same three-step authoring flow above — the homepage category grid, header/footer navigation, sitemap, search index and precache all pick up new hubs automatically. The precache budget currently has ~0.85 MB of gzip headroom (2.22 MB of 3 MB) for the next 32 pages.

## Assumptions & caveats

- **Domain:** `https://toolbox.example` until `NEXT_PUBLIC_SITE_URL` is set.
- **Salary calculator:** an illustration for FY 2025-26 (AY 2026-27), new tax regime, salaried employees, with documented assumptions (basic = 50% of CTC, HRA = 50% of basic, PF 12%, professional tax ₹2,400/yr, standard deduction ₹75,000, section 87A rebate, 4% cess). It is not tax advice and should be reviewed when tax law changes.
- **GST, EMI and other calculators** show their formulas and assumptions in the UI.
- **`lastmod`** in the sitemap comes from each tool's `lastUpdated` field (bump it when content changes); it does not read git history.
- **CSP** allows inline scripts (see notes above); revisit with hashed/nonce-based CSP if you move to a server/edge runtime.
