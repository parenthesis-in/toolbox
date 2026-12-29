# Toolbox

**Free, privacy-first online tools that never upload your files — installable, offline-capable, and built for organic search.**

Toolbox is a static-first utility platform. Every tool runs entirely in the browser (JavaScript, Web Crypto, Canvas, Web Workers), the site is exported as plain HTML/CSS/JS, and it ships as a Progressive Web App. There is no backend, no database and no file upload anywhere.

- **112 tools live — the full PRD inventory plus the Phase 5 developer expansion:** Text (14), Developer (33), Image (10), PDF (8), Calculators (14), Converters (12), Generators (5), Files (7), Date & Time (9) — 40 from Phase 1, 32 from Phase 2, 32 from Phase 3 and 8 from Phase 5. All nine categories are live.
- **Phase 4 (branch `phase-4`):** PWA share target + file handlers, Hindi core pages under `/hi/`, offline-verified Toolbox Pro licences, refreshed copy, and a 4 MB precache budget — the same 104 PRD tools.
- **Phase 5 (branch `feature/developer-tools-expansion`):** 8 more developer tools from a gap analysis of popular online developer utilities — Cron Expression Generator, JSON to YAML Converter, JSON Schema Generator, JSON Diff Checker, JSONPath Tester, Number Base Converter, HTTP Status Code Lookup and Color Contrast Checker → **112 tools / 33 developer tools**.
- **Personal tools (branch `feature/pin-tools-tool-history`):** pin any tool (up to 12) and an automatic “Recently used” history (last 20), stored only in `localStorage` — no account, no server, not sent to analytics.
- **Stack:** Next.js 15 (`output: 'export'`) · TypeScript (strict) · Tailwind CSS 3 · hand-rolled service worker · Vitest · Playwright · pdf-lib + pdf.js (PDF) · js-yaml · exifr · jsbarcode · js-beautify · sql-formatter · fast-xml-parser · turndown · qrcode · marked + DOMPurify · PapaParse · browser-image-compression · Web Share Target + File Handling APIs · Web Crypto ECDSA P-256 (Pro licences) · two root layouts `(en)` / `(hi)` · Google Analytics 4 (optional, `GA_MEASUREMENT_ID` secret)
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
| `npm run pro:keygen` | Generates the ECDSA P-256 key pair for Toolbox Pro licences (writes `.env.pro.local`, gitignored) and prints the public key |
| `npm run pro:mint -- --email … [--name …]` | Signs a `TBX1.…` licence key for a buyer (reads `PRO_LICENSE_PRIVATE_KEY` from the env or `.env.pro.local`) |
| `npm run build` | `prebuild` runs validation; then `scripts/build.ts` (clean `next build` with one automatic clean retry — Next 15's static export occasionally aborts on a transient prerender invariant, e.g. `no direct app page entry found for /about`) and `scripts/postbuild.ts` |
| `npm run preview` | Zero-dependency static server for `out/` with production-like cache headers (gzip, no-cache for `sw.js`) |
| `tsx scripts/generate-search-index.ts` | Regenerates `public/search-index.json` from the registry (run automatically by `dev` and `prebuild`) |
| `npm run test:basepath` | Builds with `NEXT_PUBLIC_BASE_PATH=/toolbox`, serves under `/toolbox/` and runs browser checks for URLs, manifest, SW scope and offline; restores the root build afterwards |

> **Set your domain before deploying:** `NEXT_PUBLIC_SITE_URL=https://your-domain.com npm run build`.
> It defaults to the placeholder `https://toolbox.example`, which is used for canonicals, sitemap, robots.txt, llms.txt and structured data.
>
> **Sub-path deployments (GitHub Pages project sites):** set `NEXT_PUBLIC_BASE_PATH=/<repo>` together with `NEXT_PUBLIC_SITE_URL=https://<owner>.github.io/<repo>`. `next.config.mjs` passes the base path to Next (`basePath`), and `withBase()` in `src/lib/site.ts` prefixes every hand-written URL (manifest, service worker + scope, banner, search index, pdf.js worker, robots). The GitHub Pages workflow does this automatically.

> **Google Analytics 4 (optional):** set `NEXT_PUBLIC_GA_MEASUREMENT_ID=G-XXXXXXXXXX` at build time to load GA4. On GitHub the deploy workflow reads it from the Actions secret **`GA_MEASUREMENT_ID`** (`Settings → Secrets and variables → Actions → Secrets`). Leave it unset to keep the site analytics-free — no Google script is requested and `trackEvent` only buffers locally.
>
> **Toolbox Pro (optional):** `NEXT_PUBLIC_PRO_CHECKOUT_URL` is the payment link shown on `/pro/`; `NEXT_PUBLIC_PRO_PUBLIC_KEY` is the public key baked into the build to verify licence keys offline. Neither is required — without them the Pro page explains that checkout/activation is not configured, and the rest of the site is unchanged.

---

## Project layout

```
src/
├── app/                       # App Router pages (all statically exported)
│   ├── (en)/                  # English root layout (lang="en") + pages
│   │   ├── layout.tsx         # Metadata defaults; renders RootDocument
│   │   ├── page.tsx           # Homepage (hero, categories, featured tools, prose)
│   │   ├── tools/page.tsx     # /tools/ explorer
│   │   ├── tools/[category]/  # Category hubs
│   │   ├── tools/[category]/[tool]/  # Generic tool page → ToolLayout
│   │   ├── about|privacy|terms|offline/
│   │   ├── pro/               # Toolbox Pro page (licence activation)
│   │   └── share-target/      # PWA share target / file handler landing page (noindex)
│   ├── (hi)/layout.tsx        # Hindi root layout (lang="hi")
│   ├── (hi)/hi/               # /hi/, /hi/tools/<category>/, /hi/about|privacy|terms|offline/
│   ├── global-not-found.tsx   # 404.html (branded 404 with header/footer/banner)
│   ├── manifest.ts            # includes share_target + file_handlers
│   ├── sitemap.ts, robots.ts, llms.txt/route.ts
├── components/
│   ├── ToolLayout.tsx         # Page template + 4 JSON-LD blocks + below-fold ad slot
│   ├── tool-ui.tsx            # Shared client primitives for all tool UIs
│   ├── Header.tsx, Footer.tsx, BannerAd.tsx  # Light theme chrome + banner ad (every page; Pro-aware)
│   ├── ToolSearch.tsx, ToolsExplorer.tsx    # Header typeahead + /tools/ explorer
│   ├── InstallPrompt.tsx, InstallButton.tsx, ServiceWorkerManager.tsx, OfflineIndicator.tsx
│   ├── RootDocument.tsx, HomeContent.tsx, CategoryHubContent.tsx, NotFoundContent.tsx  # shared en/hi views
│   ├── LanguageSwitcher.tsx   # English ↔ हिन्दी link computed from the current path
│   ├── ShareTargetClient.tsx  # shared inbox UI, recommendations, launchQueue file handler
│   ├── ProClient.tsx          # licence activation panel on /pro/
│   ├── PinButton.tsx          # local-only pin/unpin toggle (cards + tool header)
│   ├── PersonalTools.tsx      # "Pinned tools" + "Recently used" sections (home, /tools/)
│   ├── ToolHistoryRecorder.tsx # records toolbox:tool-used into local history
├── content/
│   ├── registry.tsx           # slug → lazily-loaded tool UI (one chunk per tool)
│   └── tools/{slug}.tsx       # 112 client-side tool interfaces (40 + 32 + 32 + 8)
├── lib/
│   ├── registry/              # ★ Single source of truth: metadata + copy for every tool (incl. developer-p5/)
│   ├── validate-registry.ts   # SEO/content rules (used by the build gate and Vitest)
│   ├── seo.ts                 # Titles, metadata builders, JSON-LD builders
│   ├── categories.ts, site.ts, search.ts, color.ts, utils.ts
│   ├── i18n.ts                # Locale paths, en/hi dictionaries, hreflang helpers
│   ├── logo.ts                # 2026 toolbox mark + wordmark colours, favicon/app-icon SVG (shared with generate-images.ts)
│   ├── share-target.ts, shared-inbox.ts  # file classification, recommendations, local inbox cache
│   ├── pro.ts, use-pro.ts     # ECDSA P-256 licence sign/verify + React state
│   ├── personal-tools.ts, use-personal-tools.ts  # local pins + tool history (localStorage) and hooks
│   ├── tool-index-client.ts   # lazily loads /search-index.json for personal sections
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
├── pro-keygen.ts              # Generates the Pro signing key pair (writes .env.pro.local)
├── pro-mint.ts                # Signs a licence key for a buyer
├── serve.ts                   # Static preview server for out/
tests/
├── unit/                      # registry, SEO builders, search
├── pwa.spec.ts                # Playwright: manifest, SW, offline tools, install UX, update flow
├── seo.spec.ts                # Playwright: static HTML, metadata, JSON-LD, ad-slot placement, sitemap, robots, llms.txt
├── tools.spec.ts              # Playwright: mobile mount smoke test for all 112 tool UIs
├── search.spec.ts             # Playwright: header typeahead + /tools/ explorer
├── banner.spec.ts             # Playwright: responsive banner creatives per breakpoint
├── phase2.spec.ts             # Playwright: real-file QA for PDF/image tools + Phase 2 spot checks
├── phase3.spec.ts             # Playwright: formatters, viewers, CSS/barcode, lookups, date/time, timers, advanced PDF
├── phase4.spec.ts             # Playwright: Hindi pages + shell, share target/file handlers, Pro, precache/offline
├── logo.spec.ts               # Playwright: 2026 logo mark, favicon/PWA icons, tagline and copyright line
├── pins-history.spec.ts       # Playwright: Pin tools + Recently used history (local-only, cross-tab, Hindi, mobile)
└── phase5.spec.ts             # Playwright: the 8 Phase 5 developer tools (cron, JSON↔YAML/Schema/Diff/Path, bases, HTTP codes, contrast)
```

### Phase 3 inventory (32 tools, branch `phase-3`)

| Group | Tools |
| --- | --- |
| Advanced PDF (3) | PDF to Images Converter, PDF Page Counter, PDF Metadata Viewer |
| Converters (4) | Pressure, Energy, Power, Frequency |
| CSS generators (3, developer) | Box Shadow Generator, Border Radius Generator, CSS Gradient Generator |
| Code formatters (5, developer) | XML, HTML, CSS, JavaScript and SQL Formatters |
| Barcode (1, generators) | Barcode Generator (CODE128, CODE39, EAN-13, EAN-8, UPC-A, ITF-14) |
| File utilities (7 — new **Files** hub) | File Size Converter, File Extension Lookup (173 entries), MIME Type Lookup (113 entries), JSON Viewer, XML Viewer, CSV Viewer, Markdown to HTML Converter (and HTML → Markdown) |
| Date & time (9 — new **Date & Time** hub) | Time Zone Converter, Date Calculator, Date Format Converter, Week Number Calculator, Day of the Week Calculator, Time Duration Calculator, Countdown Timer, Stopwatch, Pomodoro Timer |

> The PRD's Phase 3 summary leaves the date/time tool list and the "JSON/XML/CSV Viewer" grouping open; the nine date/time tools above (plus separate JSON, XML and CSV viewers and a bidirectional Markdown↔HTML converter) are the selection made for this branch. Formatter libraries (`js-beautify`, `sql-formatter`, `fast-xml-parser`, `turndown`), the barcode engine (`jsbarcode`) and `marked` + `DOMPurify` are loaded with dynamic `import()` on first use, so they are runtime-cached rather than precached.

## Phase 4 — share target, Hindi, Toolbox Pro

Branch `phase-4` adds capability workstreams on top of the 104-tool site (no new tools):

### PWA share target + file handlers

- **`src/app/manifest.ts`**: `share_target` (`POST`, `multipart/form-data`, action `/share-target/`; fields `title`, `text`, `url`, `shared_files` accepting images, PDF, JSON, XML, CSV, Markdown and plain text), `file_handlers` (installed app as an opener for `.pdf`, `.png/.jpg/.jpeg/.webp/.gif/.svg/.avif/.bmp`, `.json`, `.xml`, `.csv`, `.md/.markdown`, `.txt/.log`) and `launch_handler: navigate-existing`.
- **Service worker (`scripts/sw-template.js`)**: intercepts `POST /share-target/` (a static host cannot answer a POST), stores the shared files and text in the persistent **`toolbox-inbox`** Cache Storage bucket, and redirects `303` to `/share-target/?inbox=<id>`. Nothing leaves the device. The inbox is deliberately unversioned so pending shares survive worker updates, and entries are pruned after 24 hours.
- **`/share-target/`** (noindex, one banner): lists what was shared. Image and PDF files get handoff buttons to file-input tools (`/tools/<category>/<slug>/?shared=<id>`); the tool's `FileDrop` consumes the matching inbox file once, cleans the query string and processes it. Text-like files (JSON, XML, CSV, Markdown, text) show a copyable preview plus links to paste tools; shared text/URLs get copy actions and suggestions (URL Parser, JWT Decoder, JSON Formatter, Word Counter…). A manual file picker and `window.launchQueue` launches feed the same inbox.
- **Support:** Web Share Target works in Chrome/Edge/ChromeOS/Android for the installed PWA; File Handling (`launchQueue`) is desktop Chromium. Because the POST is answered by the service worker, the app must have been opened once online so the worker is installed. The manual picker and recommendations work in every browser.

### Hindi localization (`/hi/`)

- A **second root layout** (`src/app/(hi)/layout.tsx`, `<html lang="hi">`) serves the Hindi pages; the English pages moved into the `(en)` route group with their own root layout — no URLs changed.
- Hindi pages: `/hi/` (homepage), `/hi/tools/<category>/` for all nine hubs, `/hi/about/`, `/hi/privacy/`, `/hi/terms/`, `/hi/offline/`. Each has `hreflang` alternates (`en`, `hi`, `x-default`) in the head and in `sitemap.xml`, a `LanguageSwitcher` in the header (and mobile menu), and one banner with Hindi labels.
- Every tool entry carries `nameHi` + `descriptionHi` (validated: Devanagari, unique, length-bounded) and every category has `nameHi`/`labelHi`/`taglineHi`/`blurbHi`/`introHi` — shown on the Hindi hubs, homepage grid, footer, search results and offline tool list.
- The shell (header, search, footer, install prompts, offline pill, update toasts, banner labels, 404) is localized from `src/lib/i18n.ts`. **Tool interfaces and their long-form copy stay English**; Hindi hubs say so and link to the same tool pages. `/pro/` and `/share-target/` are English-only.
- Hindi pages emit `lang="hi"`, `og:locale` `hi_IN`, Hindi meta titles/descriptions and `inLanguage: 'hi'` JSON-LD; `sitemap.xml` lists all 12 Hindi core URLs with alternates.

### Toolbox Pro (offline licences)

- `/pro/` explains the optional one-time licence: it **removes the house banner** on every page in the browser where it is activated. All tools stay free without it, and the banner remains on every page for anonymous visitors.
- Key format: `TBX1.<base64url(payload)>.<base64url(ECDSA P-256 SHA-256 signature)>` carrying `{ v: 1, plan: 'lifetime', sub, name?, iat }`. Keys are verified **entirely in the browser** with Web Crypto against `NEXT_PUBLIC_PRO_PUBLIC_KEY`, stored in `localStorage` (`toolbox:pro-license`) and re-checked on every load; no account, no server call. `BannerAd` is a client component that hides itself once a valid licence is active (the static HTML always contains the banner).
- Owner workflow: `npm run pro:keygen` writes `.env.pro.local` (gitignored, mode 600) and prints the public key; put the public key in `.env.local` for local builds and in the repository variable `PRO_PUBLIC_KEY` for deploys. After a payment, `npm run pro:mint -- --email buyer@example.com --name "Buyer"` prints the key to send. Set `PRO_CHECKOUT_URL` (repository variable) / `NEXT_PUBLIC_PRO_CHECKOUT_URL` to the payment link; without either, `/pro/` explains that checkout/activation is not configured.

### Content refresh

- Registry copy re-verified (104 entries, zero validation errors). Stale "40+" and "coming next phase" copy was removed from `SITE.description`, homepage metadata, `/tools/` and both about pages — they now describe all 104 tools, nine categories, Hindi pages, share target and the single house banner accurately.

### Precache budget reshaped to 4 MB

- Phase 3 used 2,994 KB of the 3 MB gzip budget; `/pro/`, `/share-target/` and the 14 Hindi shell/hub/static pages needed room, so `BUDGET_KB` in `scripts/postbuild.ts` is now **4096 KB** (the gate still fails the build above it).
- The 16 new core pages sit in the `toolbox-shell` bucket (21 files); the tool pages stay in `toolbox-pages`. Reference build: **≈ 3.89 MB gzip transfer / 4,096 KB** (≈ 20.8 MB stored) — shell 21 files (399 KB gzip), pages 112 (2,679 KB), static 141 (661 KB), img 8 (147 KB).
- `collectStaticRefs()` matches quote-delimited asset URLs so chunks under `app/(en)/…` and `app/(hi)/…` (parentheses from the route groups) are precached too — without that fix, offline navigations would fail to boot their page chunk.
- `toolbox-inbox` is the one unversioned `toolbox-*` cache (pending shares survive updates); it is opened empty on activate and never precached.

---

## Personal tools — pinned tools & tool history

Branch `feature/pin-tools-tool-history` adds two local-only conveniences. **All data stays in the browser's `localStorage`** — nothing is uploaded, synced or sent to analytics.

### Pin Tools

- Every tool card (homepage, category hubs, `/tools/` explorer, related tools, pinned grid) carries a compact star toggle in its top-right corner (a sibling of the card link, never nested inside it), with accessible names like `Pin Word Counter` / `Unpin Word Counter` and `aria-pressed`.
- Tool pages have a labeled **Pin tool / Pinned** button next to the H1. Its accessible name is the generic `Pin tool` / `Unpin tool` (so it never collides with a tool's own action button such as “Rotate PDF”); the tooltip shows `Pin <tool name>`.
- Newest pin first; the list is capped at **12** tools (`MAX_PINNED_TOOLS`). Storage: `toolbox:pinned-tools` → JSON array of slugs (`["word-counter","json-formatter"]`); the key is removed when the last pin is cleared.
- Pinned tools appear under **“Pinned tools”** on the homepage (between the hero and the category grid) and at the top of `/tools/` — only when at least one tool is pinned. Unpinning from that grid removes the card immediately.
- Hindi hubs/home label the controls in Hindi (`वर्ड काउंटर पिन करें`, `पिन किए गए टूल्स`, …).

### Tool History

- `ToolHistoryRecorder` (mounted in `RootDocument`) listens for the existing `toolbox:tool-used` window event, fired by `trackToolUsed` → `trackEvent('tool_used', { tool, offline })` only when a tool actually produces a result (opening a page without using a tool is **not** recorded; `trackToolUsed` already debounces per tool).
- Stores the last **20** entries as `{ slug, at }` in `toolbox:tool-history`; re-using a tool moves it to the front without duplicating it.
- The last 20 tools appear under **“Recently used”** as compact category-tinted pills (newest first) on the homepage and at the top of `/tools/`, with a **Clear history** button that removes the key and hides the section.

### How it is wired

- `src/lib/personal-tools.ts` — pure list helpers (`parsePinnedTools`, `togglePinnedTool`, `parseToolHistory`, `addToolHistoryEntry`, `removeToolHistoryEntry`) plus guarded localStorage access, referentially-stable snapshots and a shared listener set; it listens for the browser `storage` event, so pins/history stay in sync across open tabs instantly. Corrupt values or blocked storage degrade to empty lists without errors.
- `src/lib/use-personal-tools.ts` — `usePinnedTools()` / `useToolHistory()` via `useSyncExternalStore` (server snapshot = empty, so static HTML never contains personal sections and hydration never mismatches).
- `src/lib/tool-index-client.ts` — lazily loads the existing slim `/search-index.json` (already precached by the service worker) to resolve stored slugs into names, descriptions, categories and Hindi names without embedding tool data in every page.
- `src/components/PinButton.tsx`, `PersonalTools.tsx`, `ToolHistoryRecorder.tsx`; `ToolCard.tsx` and `ToolLayout.tsx` host the pin controls; `HomeContent.tsx` and `(en)/tools/page.tsx` render `PersonalTools`.
- The English and Hindi privacy policies document both keys (`toolbox:pinned-tools`, `toolbox:tool-history`); README testing covers unit, browser, cross-tab and mobile checks.

## Phase 5 — developer tools expansion (8 tools, 112 total)

After Phase 4 the developer hub had 25 tools. A survey of widely used online developer-tool collections (e.g. dot.tools, DevZone Tools, DevBrainiac, thecoding.club, utilitykit.tools, errorfix, OnlineToolHubs) showed recurring capabilities missing from the site: cron schedule parsing, the JSON → YAML direction, JSON Schema inference, semantic JSON diffing, JSONPath querying, arbitrary number-base conversion, an HTTP status reference and WCAG contrast checking. All eight were added as client-side, offline-capable developer tools (phase 5) with full SEO entries, Hindi names/descriptions and unit + browser tests. No new npm dependency was added.

| Tool (slug) | What it does |
| --- | --- |
| **Cron Expression Generator** (`cron-expression-generator`) | Raw 5-field input + synced builder (minute, hour, day of month, month, day of week; names and ranges accepted), 8 presets, plain-English description, next 8 local run times, Vixie DOM/DOW OR semantics, leap years, DST-gap skipping, "Never runs" detection for impossible dates, clear field errors (6-field/seconds expressions rejected). |
| **JSON to YAML Converter** (`json-to-yaml`) | Live JSON → YAML via `js-yaml`'s `dump` (v5 `quoteStyle`), 2/4-space indent, sort keys A–Z, quote-all-strings option, JSON parse errors with line/column/snippet, byte/line/key stats, copy + `data.yaml` download. Completes the YAML ↔ JSON pair. |
| **JSON Schema Generator** (`json-schema-generator`) | Infers a JSON Schema from sample JSON: objects/properties, `required` (toggle), `additionalProperties: false` (toggle), merged array item schemas (unions / `anyOf` for structural mixes), integer vs number, conservative format detection (email, date-time, date, time, uri, uuid, ipv4 — toggle), Draft 2020-12 or Draft 7 `$schema`, copy + `schema.json` download. |
| **JSON Diff Checker** (`json-diff`) | Semantic diff of two JSON documents: added / removed / changed entries with readable paths (`$.items[2].price`, `$["weird key"]`), key order ignored, optional "Ignore array order" multiset matching, per-side parse errors, summary stat cards, "No differences" state, copyable/downloadable JSON report. |
| **JSONPath Tester** (`jsonpath-tester`) | Hand-written, safe JSONPath evaluator (no `eval`/`new Function`) supporting `$`/`@`, dot/bracket keys, indexes, wildcards, slices (incl. negative/stepped), unions, recursive descent `..`, and filters `[?(@.price < 10 && @.isbn)]` with comparisons, `&&`/`||`/`!`, parentheses and existence checks; document-order matches with paths and values, example queries, positioned syntax errors. |
| **Number Base Converter** (`number-base-converter`) | BigInt conversion for bases 2–36: binary/octal/decimal/hex quick bases + any base select, optional `0x`/`0b`/`0o` prefix detection (overrides From base), negative values, grouping separators, ungrouped copy values, common-bases table + all bases 2–36, bit length, invalid-digit positions. |
| **HTTP Status Code Lookup** (`http-status-codes`) | 62 IANA/RFC 9110 status codes (1xx–5xx) with plain-English meanings, older aliases, RFC references; ranked search over code/name/meaning/alias/RFC; class filter chips with counts; copy per row. |
| **Color Contrast Checker** (`color-contrast-checker`) | WCAG 2.x relative-luminance contrast ratio with text/background hex inputs + pickers, swap, live preview, pass/fail badges for AA/AAA normal & large text and UI components, nearest lighter/darker accessible text suggestions with one-click apply, copyable summary. |

Implementation notes: pure logic lives in `src/tools/developer/<slug>.ts` with vitest suites (290 new tests); registry entries live in `src/lib/registry/developer-p5/<slug>.ts` and are aggregated by `src/lib/registry/developer-p5.ts`; UIs are in `src/content/tools/<slug>.tsx`. `Phase` now allows `5` (`src/lib/types.ts`, validator, `isPublishedTool`). The two tools that were at risk of having no inbound internal link (`http-status-codes`, `color-contrast-checker`) are linked from `url-parser` and `gradient-generator` respectively. New OG cards and screenshots (112 tools) were regenerated.

## Theme & banner ad

**Theme:** light and minimal with an indigo accent (`brand-600 #4f46e5`): white surfaces, thin `slate-200` borders, slate text, compact 8 px-radius buttons.

- **Header:** logo left · search centred (compact typeahead with keyboard navigation, reads `/?q=`) · **Install app** button + **Tools** link right; search moves to a second row on mobile. `Install app` / `Install Toolbox` open the native prompt when available, otherwise link to `/offline/`, and disappear when running standalone.
- **Homepage:** light centred hero (H1, sub-line, Install + Browse buttons, trust line, “Popular right now” pills) → **Browse by category** grid showing all nine hubs, each live with its real tool count) → **Popular tools** → trust row (Private by design · Instant · Installable and offline) → short prose block.
- **Footer:** light, five columns (brand, Tools, Categories, About, Privacy & security); brand block shows the 2026 logo, the tagline “Simple Tools. Big Productivity.” and the copyright line `© <year> Nook · Parenthesis India Tech Solutions. Free tools for everyone.` (Hindi pages keep the legal name and localise the trailing phrase and tagline).

**Brand (2026 refresh):** the header/footer logo is a blue toolbox with a white wrench, navy handle, three teal sparks and a navy/teal “Tool” + “box” wordmark — artwork defined once in `src/lib/logo.ts` (`toolboxGlyphSvg`, `appIconSvg`, `faviconSvg`) and reused by `Logo.tsx`, `public/favicon.svg`, all PWA/app icons (`icon-48…512`, `maskable-*`, `apple-touch-icon`) and the Open Graph cards/screenshots in `scripts/generate-images.ts`. The site accent colour (indigo `brand-600`) is unchanged; the footer carries the tagline “Simple Tools. Big Productivity.” and the legal line `© <year> Nook · Parenthesis India Tech Solutions. Free tools for everyone.`.

**Banner ad** — `src/components/BannerAd.tsx` renders the supplied **“A quieter corner of the web”** creatives — a wide banner for larger screens and a tall poster for phones — on **every page**, in one clearly labelled slot (`data-ad-slot="leaderboard"`, `data-ad-creative="quieter-corner"`, `aria-label="Advertisement"`, “Advertisement / Sponsored” caption):

| Page | Position |
| --- | --- |
| Homepage | Under the “Popular tools” heading, below the category grid (below the fold) |
| Category hubs (9) | Below the tool grid |
| `/tools/` index | Below the tool grid |
| Tool pages (112) | Strictly below the fold, **after the FAQ and Related tools** — never above the tool UI |
| About, Privacy, Terms, Offline | Beneath the page content (inside the article column) |
| Toolbox Pro, share-target | Beneath the page content |
| Hindi core pages (`/hi/`, `/hi/tools/<category>/`, `/hi/about\|privacy\|terms\|offline/`) | Same positions as their English counterparts; banner label/alt in Hindi |
| 404 page | Beneath the message |

**Creative & delivery (different asset per breakpoint, nothing cropped):** `<picture>` serves the **wide 1009 × 260 banner** from 640 px up (`quieter-corner-desktop.webp`, 25 KB, with a 114 KB PNG fallback) and the **full 1176 × 864 poster** on phones below 640 px (`media="(max-width: 639px)"` → `quieter-corner-mobile.webp`, 58 KB, with a 467 KB PNG fallback). Each asset is shown whole at its own natural aspect ratio — `aspect-[1176/864] sm:aspect-[1009/260]` reserves the exact box before the image loads, so CLS stays at 0 and no artwork is ever stretched or cropped (`object-fit` is never `cover`). The image is `loading="lazy" decoding="async"`. Both WebP files are precached by the service worker, so the right creative renders offline too, including on `/offline/`.

**Phase 4:** `BannerAd` is now a client component: it swaps label/alt text on `/hi/` pages and hides itself after hydration when a valid Toolbox Pro licence is active. The static HTML still contains the banner, so anonymous visitors and crawlers always get it.

**Privacy:** the banner is a plain link to `https://nook.parenthesis.in/` (`target="_blank" rel="noopener noreferrer"`) with descriptive `alt` text — no ad script, tracker or cookie, and no access to tool input or results (documented in the privacy policy, §5). Selecting it opens the advertiser’s website in a new tab, where its own privacy policy applies.

**To swap or sell it:** replace the four files in `public/banners/` (`quieter-corner-desktop.webp/.png` 1009 × 260, `quieter-corner-mobile.webp/.png` 1176 × 864) and update `href`, `alt`, `DESKTOP` dimensions and the aspect-ratio classes in `BannerAd.tsx` (mirror them in `public/offline.html`) — or, for a third-party ad network, paste its snippet inside the element carrying `data-ad-slot`, keep the reserved aspect-ratio (CLS stays at 0), and allow the network’s origins in the CSP in `public/_headers` (`script-src`, `connect-src`, `frame-src`, `img-src`). Automated tests assert that every page (homepage, 9 hubs, `/tools/`, all 104 tool pages, about, privacy, terms, offline and 404) has exactly one banner slot, that tool-page banners come after the FAQ and related tools, and that the creative markup is present (phone poster source below 640 px, wide banner source above, PNG fallback, lazy loading, no `object-cover`, alt text, `noopener noreferrer` link). `tests/banner.spec.ts` checks the real breakpoint swap in a browser: 1009 × 260 wide banner on desktop, 1176 × 864 poster on mobile, and that resizing across 640 px swaps both the asset and the reserved box.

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
| `src/app/manifest.ts` → `/manifest.webmanifest` | Generated at build time: `id`/`start_url: /?source=pwa`, `scope: /` (prefixed with `NEXT_PUBLIC_BASE_PATH`), standalone + display_override, 9 icon sizes + maskable, wide/narrow screenshots, 3 shortcuts, **`share_target`** (`POST /share-target/`, `shared_files`), **`file_handlers`** (installed app opens images/PDF/JSON/XML/CSV/Markdown/text) and **`launch_handler: navigate-existing`** (Phase 4) |
| `scripts/sw-template.js` | Service worker source (precache, runtime strategies, offline fallback, update flow, cache pruning) |
| `scripts/postbuild.ts` | Builds the precache manifest, writes `out/sw.js`, enforces the **4 MB** gzip budget (`BUDGET_KB = 4096`, raised in Phase 4), validates the release gate (manifest incl. share target/file handlers, icons, screenshots, headers, sitemap, Hindi outputs), writes `out/precache-report.json` |
| `src/app/(en)/layout.tsx`, `src/app/(hi)/layout.tsx`, `RootDocument.tsx` + `ServiceWorkerManager.tsx` + `lib/pwa.ts` | Two root layouts (English `lang="en"`, Hindi `lang="hi"`) share `RootDocument`; registers the service worker in production (`/sw.js`, or `/sw.js?v=<NEXT_PUBLIC_BUILD_ID>` in deploy builds), shows "ready to work offline" once, drives the update toast (localized) |
| `InstallPrompt.tsx` / `InstallButton.tsx` / `lib/pwa.ts` | Deferred `beforeinstallprompt`, dismissible banner (homepage after a delay; tool pages once after first successful tool use), one-time iOS Share-sheet hint, hidden in standalone; strings follow the page language (`/hi/` → Hindi) |
| `OfflineIndicator.tsx` | Sticky "Offline — tools still work" bar (Hindi on `/hi/`) when `navigator.onLine === false` |
| `src/lib/shared-inbox.ts`, `src/lib/share-target.ts`, `ShareTargetClient.tsx` | Share-target inbox in Cache Storage (`toolbox-inbox`), file classification + accept matching + tool recommendations, `/share-target/` UI and `launchQueue` file-handler consumer |

### Precache manifest (generated from the registry)

| Bucket | Contents | Cache | Strategy |
| --- | --- | --- | --- |
| Shell | `/`, `/tools/`, `/offline/`, `/offline.html`, `/search-index.json`, `/pro/`, `/share-target/`, `/hi/`, the 9 `/hi/tools/<category>/` hubs and `/hi/about\|privacy\|terms\|offline/` (21 files) | `toolbox-shell-<v>` | Precached on install |
| Pages | All 112 tool HTML pages | `toolbox-pages-<v>` | Precached; navigations are network-first with runtime caching, falling back to cache, then `/offline/`. English category hubs, `/tools/` and unvisited Hindi pages beyond the precached set are runtime-cached on first visit, and an unvisited hub falls back to the precached `/offline/` page (which lists every tool) |
| Static | Every `/_next/static` CSS/JS file referenced by those pages **plus every tool's UI chunk** (from `.next/react-loadable-manifest.json`) | `toolbox-static-<v>` | Precached; cache-first, immutable |
| Heavy libs | `marked`, `dompurify`, `qrcode`, `papaparse`, `browser-image-compression`, `pdf-lib`, `pdf.js`, `jsbarcode`, `js-beautify`, `sql-formatter`, `fast-xml-parser`, `turndown` and other lazily imported chunks | `toolbox-chunks-<v>` | Stale-while-revalidate, cached on first use |
| Images | Core icons + favicon + both banner WebP creatives, wide and tall (and any image viewed at runtime) | `toolbox-img-<v>` | Cache-first |
| Share inbox | Payloads POSTed to `/share-target/` or handed over by `launchQueue` / the manual picker (never precached) | `toolbox-inbox` (persistent, unversioned) | Local-only; consumed once by `FileDrop`, removed manually, or pruned after 24 h |

- **Budget:** the post-build gate fails if precache **transfer size (gzip)** exceeds **4 MB** (`BUDGET_KB = 4096` since Phase 4; Phase 3 was 3 MB) — this is what the browser downloads at install. Stored (decoded) size is reported alongside it in `out/precache-report.json`; the manifest itself is public too. Reference build: **3,886 KB gzip / 4,096 KB**, ≈ 20.8 MB stored (shell 21 files · 399 KB gzip, pages 112 · 2,679 KB, static 141 · 661 KB, img 8 · 147 KB).
- **No-cache for `/sw.js` and `/manifest.webmanifest`** is set in `public/_headers` (Cloudflare Pages) and mirrored by `scripts/serve.ts`.

### Offline behaviour

- Pure-logic tools — converters, calculators, text tools, most developer tools, CSS generators, file lookups/viewers, date & time tools and the password/random/palette generators: **work offline immediately after install** — HTML *and* the tool's UI chunk are precached.
- Tools backed by lazily imported libraries — QR and barcode generators, Markdown previewer, Markdown↔HTML, JSON↔CSV, YAML→JSON, image tools (including the metadata viewer) and all eight PDF tools (pdf-lib / pdf.js, plus JSZip-free `createZip`): **work offline after first use** of that tool — the heavy chunks are runtime-cached on first use, and the pdf.js worker (`/pdf.worker.min.mjs`) is cached the same way. Formatter engines (`js-beautify`, `sql-formatter`, `fast-xml-parser`, `turndown`, `marked`, `DOMPurify`) and parsers (`PapaParse`) follow the same rule.
- Header search keeps working offline: its slim index (`/search-index.json`) is precached once with the shell.
- Unvisited uncached pages: navigation falls back to `/offline/` (precached) with links to cached tools.
- Phase 4: the Hindi core pages (`/hi/`, `/hi/tools/<category>/`, `/hi/about|privacy|terms|offline/`), `/pro/` and `/share-target/` are precached with the shell, so they load offline too. Sharing works offline as well: the service worker answers the POST, stores the payload locally and redirects to the precached `/share-target/` page.
- Sharing to Toolbox requires the PWA to be installed and its service worker active (open it once online). Tools that consume a handed-off file (`FileDrop`-based image/PDF tools) are precached page + UI chunk; their heavy library chunks load on first use as usual.

### Update flow

1. Deploy publishes new hashed assets and a new `sw.js` (version = content hash of the precache set). On GitHub Pages the deploy workflow also sets `NEXT_PUBLIC_BUILD_ID=<sha>-<run_id>-<attempt>`, so pages register `/sw.js?v=<build>` — Cloudflare (which caches `.js` by URL in front of GitHub Pages and ignores `_headers`) treats every deploy as a fresh object, with no stale-worker window after a deploy. Local/CI builds leave the variable unset and register plain `/sw.js`; `public/_headers` still sends `no-cache` where it is honoured (Cloudflare Pages).
2. Browser fetches the (unversioned or build-versioned) worker, installs the new one; it **waits** (no `skipWaiting` on install).
3. `ServiceWorkerManager` detects a waiting worker while the page is controlled → shows a non-blocking **"New version available — Refresh"** toast. Nothing reloads mid-use.
4. Clicking **Refresh** posts `{ type: 'SKIP_WAITING' }`; on `controllerchange` the page reloads once. On activate, every `toolbox-*` cache not belonging to the current version is deleted (the persistent `toolbox-inbox` share cache is kept), and clients are claimed.
5. `sw_updated` analytics event fires after the reload.

---

## Privacy & security

- No uploads, no accounts, no server. All processing happens in the tab; working data is never written to storage.
- `public/_headers`: CSP, COOP `same-origin`, COEP `require-corp`, `nosniff`, HSTS, Referrer-Policy, Permissions-Policy, `X-Frame-Options: DENY`.
- Tool UIs never load third-party scripts; every tool library is bundled locally. The only optional third-party script is **Google Analytics 4** (`gtag.js` from `googletagmanager.com`), loaded on the client after mount only when `NEXT_PUBLIC_GA_MEASUREMENT_ID` was set at build time and the browser does not send Global Privacy Control or Do Not Track.
- Analytics facade (`lib/analytics.ts`): event names + coarse properties only (never input, file names, file contents or raw search queries). Forwards to `window.plausible`, `window.toolboxAnalytics.track` and Google Analytics 4 (`window.gtag('event', …)`) when present, and buffers the last 50 events in `sessionStorage` for local QA. **Google Analytics 4** is wired in `src/lib/ga.ts` + `src/components/GoogleAnalytics.tsx`: the measurement ID comes from `NEXT_PUBLIC_GA_MEASUREMENT_ID` (deploy workflow ← GitHub secret `GA_MEASUREMENT_ID`); `gtag.js` is injected after mount (never in the static HTML), configured with `send_page_view: false`, and one `page_view` is sent per route change alongside the product events. Missing/invalid IDs load nothing; Global Privacy Control and Do Not Track skip loading entirely. `public/_headers` CSP allows `www.googletagmanager.com` (script) and `*.google-analytics.com` / `*.analytics.google.com` / `*.googletagmanager.com` (connect/img). The privacy policy (English + Hindi) documents GA4, its cookies (`_ga`, `_ga_<id>`) and the GPC/DNT behaviour.
- **Share target (Phase 4):** shared files and text are written to the browser's `toolbox-inbox` Cache Storage bucket, are never uploaded or sent anywhere, and are removed when a tool consumes them, when you press Remove, or after 24 hours.
- **Pinned tools & history (personal tools branch):** `toolbox:pinned-tools` stores up to 12 pinned tool slugs and `toolbox:tool-history` stores the last 20 used tools (`{ slug, at }`). Both live only in this browser's `localStorage`, are never sent to the server or analytics, and can be cleared from the UI (unpin / Clear history) or by clearing site data.
- **Toolbox Pro (Phase 4):** a licence key is stored in `localStorage` under `toolbox:pro-license` and verified locally with Web Crypto (ECDSA P-256) against the build's public key. No account, no server call, no licence check over the network.
- Local storage keys are documented in `/privacy/`.

### Notes where the implementation differs from the PRD text

| PRD | Implementation | Why |
| --- | --- | --- |
| CSP `script-src 'self' 'wasm-unsafe-eval'` | `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'` | Next.js static export embeds per-page inline hydration/flight scripts; per-page hashes cannot be expressed in static `_headers`. Scripts are still restricted to this origin (no third-party script origins). |
| `self.skipWaiting()` on install + "new version available" toast | New workers wait; `SKIP_WAITING` is sent only when the user clicks Refresh; first install activates immediately and claims clients | Required for a real "new version available" prompt; avoids force-reloads mid-tool-use. |
| Tool UI chunks are only runtime-cached | Tool UI chunks are precached; only heavy libraries (`marked`, `dompurify`, `qrcode`, `papaparse`, `browser-image-compression`) are runtime-cached on first use | Makes the PRD's "100% offline after install" true for text/dev/calc/generator tools while keeping the image/QR/Markdown/CSV tools "offline after first use". |
| "Precache ≤ 3 MB" | Gate measures gzip transfer size against a **4 MB** budget (`BUDGET_KB = 4096`, raised in Phase 4 from 3 MB); stored size is reported too — reference build ≈ 3.89 MB gzip transfer (3,886 KB of the 4,096 KB cap), ≈ 20.8 MB stored across 21 shell/core pages + 112 tool pages + 141 static files + 8 images | Phase 3 already used 2.99 MB of the 3 MB cap; the Hindi core pages, `/pro/` and `/share-target/` no longer fit under 3 MB. Category hubs stay runtime-cached |
| Category width in titles | `buildToolTitle()` falls back to shorter templates for long names | Keeps every tool title ≤ 60 chars while preserving the brand and primary keyword. |
| Ads / Pro licence | One house banner (the supplied creative) stays on every page for anonymous visitors, rendered as a plain image link with no ad-network script; tool pages show it only below the fold, after the FAQ and related tools. An optional one-time **Toolbox Pro** licence (signed key verified offline) hides it. Payment link and signing keys are build-time configuration (`PRO_CHECKOUT_URL`, `PRO_PUBLIC_KEY`), not part of the repo | Keeps the earlier instruction (banner visible on all pages) while making the roadmap's one-time Pro real without a backend |
| Hindi scope | `/hi/` covers the homepage, nine hubs, about, privacy, terms and offline plus the shell; tool interfaces and long-form tool copy stay English | Translating all 104 tool pages (~80k words) was out of scope for this phase; Hindi hubs link to the English tools and note it |
| Share target | `POST /share-target/` is answered by the service worker and stored in a local Cache Storage inbox | Static hosts cannot answer POST, and keeping the payload local preserves the no-upload promise; Chromium/Android support share target, desktop Chromium supports file handlers |

---

## Testing

- **Vitest** (`npm test`) — **2,474 tests in 124 files**: every tool's pure logic (all 112 tools), colour helpers, search ranking, SEO builders, the full registry/SEO/content lint (`tests/unit/registry.test.ts`, covering all 104 tools incl. Hindi metadata), Phase 4 units — locale path/alternates/dictionary parity (`i18n.test.ts`), Pro key sign/verify/tamper cases (`pro.test.ts`), share-target classification/accept matching/recommendation validity (`share-target.test.ts`) and the shared inbox cache (`shared-inbox.test.ts`) — plus GA helpers (`ga.test.ts`, `analytics.test.ts`), the versioned service-worker URL (`pwa.test.ts`) personal-tools list parsing/storage/subscriptions (`personal-tools.test.ts`) and the Phase 5 tools (cron 51, JSON → YAML 17, JSON Schema 34, JSON diff 37, JSONPath 57, number bases 36, HTTP status codes 25, colour contrast 33).
- **Playwright** (`npm run test:pwa`, requires `npm run build` first) — **319 tests in 11 specs**:
  - manifest validity, declared icon/screenshot/shortcut existence and no-cache headers
  - service worker registration, cache buckets and precache contents
  - **offline (8 tools sampled with the network disabled):** Word Counter, Character Counter, JSON Formatter, Base64 Encoder & Decoder, GST Calculator and Password Generator (precached, work after install) plus QR Code Generator and Markdown Previewer (warmed online once, then reloaded offline — "offline after first use")
  - **install UX:** homepage banner appears after a delay and never returns once dismissed; tool-page banner waits for the first successful tool use; standalone mode hides all install UI; iOS Safari shows the one-time Share-sheet hint (headless Chromium has no real `beforeinstallprompt`, so the test dispatches a faithful stub)
  - update flow: simulate a new deploy (`out/sw.js` with a new version) → toast → Refresh → new caches, old caches pruned
  - static-HTML SEO for every one of the 112 tool pages, the 9 hubs, sitemap, robots.txt, llms.txt and 404 — including banner placement (exactly one per page — homepage, hubs, `/tools/`, all 112 tool pages, about, privacy, terms, offline and 404; tool-page banners come after the FAQ and related tools) and the creative markup (phone poster + desktop wide sources, PNG fallback, lazy loading, alt text, `noopener noreferrer` link, all assets served as images)
  - mount smoke test for all 112 tool UIs at a 390 px viewport (lazy chunk loads, no horizontal overflow, zero console/page errors)
  - **Phase 2 file QA (`tests/phase2.spec.ts`):** real PDFs and images pushed through the browser tools — Merge PDF (3 pages out), Split PDF (one file per range), Rotate PDF (only the selected page turned 90°), PDF Page Extractor (typed page order kept), Images→PDF (two pages, A4 orientation per image), Blur/Rotate Image (output pixels checked with sharp), Image Metadata Viewer, Favicon Generator (valid ZIP containing all six icons) plus converter, calculator, text and developer spot checks
  - header typeahead (keyboard navigation, Escape, no-results fallback, `/?q=` prefill, mobile search row) and the `/tools/` explorer (search + category chips)
  - offline search: `/search-index.json` is precached and the header typeahead returns results with the network disabled
  - **Phase 3 tool QA (`tests/phase3.spec.ts`):** XML/HTML/CSS/JS/SQL formatters on real input, CSS generators' output, Barcode preview + SVG/PNG downloads, JSON/XML/CSV/Markdown viewers and Markdown↔HTML, file size/extension/MIME lookups, Phase 3 converters, date calculator clamping, ISO week numbers, time-zone conversion (New York → Kolkata), duration, stopwatch start/lap/reset, Pomodoro skip to short break, countdown presets, PDF→Images (pdf.js render + ZIP with PNGs), PDF Page Counter (totals 3 pages) and PDF Metadata Viewer (title/author)
  - **Phase 4 QA (`tests/phase4.spec.ts`):** Hindi home, all 9 Hindi hubs and Hindi static pages (lang, hreflang, banner, Hindi tool names), language switcher and Hindi search, mobile overflow; share-target manual picker → handoff → `FileDrop` auto-load for PNG and PDF, text-file preview + copy, service-worker `POST /share-target/` → 303 redirect → share page → tool handoff, shared text/URL suggestions, `launchQueue` file-handler launches, friendly error notice; Pro page + activation form errors; 4 MB precache budget, offline `/hi/`, `/pro/` and `/share-target/`, manifest share target/file handlers.
  - **Brand/logo QA (`tests/logo.spec.ts`):** new toolbox mark + navy/teal wordmark in the header/footer (unique gradient ids), footer tagline, exact copyright line `© 2026 Nook · Parenthesis India Tech Solutions. Free tools for everyone.` (and Hindi variant), favicon.svg/PWA icons derived from the same artwork (pixel-checked icon-512.png), mobile header with no overflow.
  - **Personal tools QA (`tests/pins-history.spec.ts`):** pinning from the explorer, a hub card and the tool-page header (newest first, persists after reload, unpin cleans storage), Pinned tools + Recently used on `/` and `/tools/`, history recorded only when a tool produces a result, de-duplication/order, Clear history, cross-tab sync via the `storage` event, Hindi labels, mobile overflow, privacy-key documentation and clean static HTML for fresh visitors.
  - **Phase 5 QA (`tests/phase5.spec.ts`):** cron builder/presets/description/next runs/"Never runs"/field errors; JSON → YAML live conversion, sort keys, quote-all, error and empty states; JSON Schema formats, required and additionalProperties options, draft switch, errors; JSON diff sample counts, semantic changes, ignore-array-order, identical state, errors; JSONPath authors/filters/prices/negative index/errors; number-base prefixes, bases, negatives, invalid digits; HTTP status search/ranking/class filter/empty state/clear; contrast ratio, pass/fail badges, suggestion apply, swap, invalid hex.
  - **sub-path QA (`scripts/qa-basepath.ts`, `npm run test:basepath`):** builds `NEXT_PUBLIC_BASE_PATH=/toolbox` + `NEXT_PUBLIC_SITE_URL=https://example.github.io/toolbox`, serves it under `/toolbox/` and verifies 404 outside the base, prefixed manifest/canonical/OG/sitemap/robots/llms.txt, internal links, banner, header search, pdf.js worker, service-worker scope `/toolbox/`, precache keys and offline tool use — this is the shape deployed to GitHub Pages
- **CI** (`.github/workflows/ci.yml`): validate → typecheck → unit tests → build (+ PWA gate) → Playwright.
  - The GitHub repository `parenthesis-in/toolbox` uses the **SHA-256 object format**, and `actions/checkout@v4` initialises a SHA-1 repo that cannot fetch from it (`couldn't find remote ref <sha>`). Both workflows therefore do a small manual checkout (`git init --object-format=sha256` → `git fetch origin "${GITHUB_REF}"` → `git checkout FETCH_HEAD`) instead of `actions/checkout`. If you prefer stock tooling (or a host that only clones SHA-1), recreate the GitHub repo without SHA-256 and switch back to `actions/checkout@v4`.

### Reference Lighthouse audit (local production-like preview)

`npm run build && npm run preview`, then Lighthouse 11 with mobile defaults against the exported `out/` (the preview server gzips text responses just like Cloudflare does):

| Page | Performance | Accessibility | Best Practices | SEO | PWA | LCP | CLS | TBT |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Homepage `/` (104 tools, Phase 4 shell, banner below the fold) | 97 | 100 | 100 | 100 | 100 | 2.7 s | 0 | 0 ms |
| Hindi homepage `/hi/` | 97 | 100 | 100 | 100 | 100 | 2.7 s | 0 | 0 ms |
| Toolbox Pro `/pro/` | 97 | 100 | 100 | 100 | 100 | 2.6 s | 0 | 0 ms |
| Hindi hub `/hi/tools/date-time/` | 96 | 100 | 100 | 100 | 100 | 2.8 s | 0 | 0 ms |
| Share target `/share-target/` (noindex utility page) | 88 | 100 | 100 | 93 | 100 | 2.7 s | 0.184 | 0 ms |

> Phase 3 reference for comparison: Files hub 98, SQL Formatter 98, PDF to Images 98 (LCP 2.3 s). `/share-target/` is deliberately `noindex`, so Lighthouse's SEO audit drops to 93 (`is-crawlable` is expected); its client-rendered inbox list also accounts for the only non-zero CLS and lower performance score, and it is not a landing page.

Lighthouse's PWA category confirms installability (installable manifest, maskable icon, splash screen, themed omnibox, viewport, content width); the offline and update behaviour is covered by the Playwright tests below. Scores vary with hardware and throttling — re-run after deploying behind Cloudflare.

---

## Deployment

### Cloudflare Pages (recommended)

1. Connect the repository; framework preset **None** (or Next.js static HTML export).
2. Build command: `npm run build` · Output directory: `out` · Node 22.
3. Environment variables: `NEXT_PUBLIC_SITE_URL=https://your-domain.com` (Cloudflare Pages serves from the domain root — leave `NEXT_PUBLIC_BASE_PATH` unset). Optional: `NEXT_PUBLIC_GA_MEASUREMENT_ID` (Google Analytics 4), `NEXT_PUBLIC_PRO_CHECKOUT_URL` and `NEXT_PUBLIC_PRO_PUBLIC_KEY` (Toolbox Pro). If you use `public/_headers`, its CSP already allows the GA4 hosts.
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
2. Push to `main` (or run the workflow manually). With no further configuration the site deploys to `https://parenthesis-in.github.io/toolbox/`. **Production for this repository is the custom domain `https://toolbox.parenthesis.in`** — the repository variable `PAGES_CUSTOM_DOMAIN=toolbox.parenthesis.in` makes the workflow build with root URLs (`NEXT_PUBLIC_BASE_PATH` empty, `NEXT_PUBLIC_SITE_URL=https://toolbox.parenthesis.in`) and write `out/CNAME`; DNS is a Cloudflare-proxied `CNAME`/A record to GitHub Pages.
3. Optional Google Analytics 4: add the repository **secret** **`GA_MEASUREMENT_ID`** (Settings → Secrets and variables → Actions → Secrets → New repository secret) with your GA4 measurement ID (`G-XXXXXXXXXX`, from analytics.google.com → Admin → Data streams → Web). The deploy workflow passes it to the build as `NEXT_PUBLIC_GA_MEASUREMENT_ID`; re-run **Deploy to GitHub Pages** after adding it. Without the secret no Google script is loaded. (The ID ends up in the public HTML by design — it is a site identifier, not a credential — but keeping it in Secrets keeps it out of the repo and configurable without a commit.)
4. Optional Toolbox Pro: add repository variables **`PRO_CHECKOUT_URL`** (payment link) and **`PRO_PUBLIC_KEY`** (output of `npm run pro:keygen`). The deploy workflow passes them to the build as `NEXT_PUBLIC_PRO_CHECKOUT_URL` and `NEXT_PUBLIC_PRO_PUBLIC_KEY`.
5. Optional custom domain: add the repository variable **`PAGES_CUSTOM_DOMAIN`** (Settings → Secrets and variables → Actions → Variables), e.g. `toolbox.parenthesis.in`, and add the same domain in Settings → Pages → Custom domain (DNS `CNAME` → `parenthesis-in.github.io`; a Cloudflare-proxied record works — HTTPS is served at Cloudflare's edge). The workflow then builds with root URLs and writes `out/CNAME`. Set this variable *before* the first deploy after adding the custom domain: a build made for `/toolbox` references `/toolbox/_next/…` and will not find its assets when GitHub Pages serves it at the domain root.

**How sub-path deployments work (`NEXT_PUBLIC_BASE_PATH=/toolbox`)**

- `next.config.mjs` sets Next's `basePath`, so routes, `next/link` hrefs, the router and `/_next/static/*` assets are prefixed automatically.
- `withBase()` (`src/lib/site.ts`) prefixes everything Next does not rewrite: the generated manifest (`src/app/manifest.ts` → `start_url: /toolbox/?source=pwa`, `scope: /toolbox/`, icons/screenshots/shortcuts), banner image sources, the header search index fetch, the pdf.js worker URL, the service-worker URL/scope (`/toolbox/sw.js`, scope `/toolbox/`) and `robots.txt`'s disallow entry.
- Metadata canonicals, Open Graph/Twitter images and icons use `absUrl()`, and `NEXT_PUBLIC_SITE_URL` includes the sub-path — so sitemap, `llms.txt` and JSON-LD all carry `/toolbox/…`.
- `scripts/postbuild.ts` prefixes every precache URL, passes `BASE` into the service worker (so `/toolbox/offline/`, `/toolbox/search-index.json`, `/_next/static` detection and scope checks work), validates the prefixed manifest, and rewrites the links inside the static `offline.html` fallback.
- `scripts/serve.ts` emulates the sub-path locally with `SERVE_BASE_PATH=/toolbox`, which is what `npm run test:basepath` uses; CI runs that check after the regular Playwright suite.

**Notes**

- GitHub Pages cannot send the `_headers` file (CSP, COOP/COEP, no-cache for `/sw.js` + `/manifest.webmanifest`). To keep the same headers and cache rules, put Cloudflare in front of the Pages domain (proxied DNS record, SSL **Full (strict)**) and use **Transform Rules** to inject the header block from `public/_headers` plus **Cache Rules** to bypass `/sw.js` and `/manifest.webmanifest` — **bypassing `/sw.js` is mandatory, a cached service worker silently breaks updates**. Under the project-site URL the same files live at `/toolbox/sw.js` and `/toolbox/manifest.webmanifest`.
- The deploy workflow rebuilds the site itself (validate + build + PWA gate); the separate **CI** workflow runs the typecheck, unit tests, Playwright tests and the base-path check on every push.
- GitHub Pages has a soft 1 GB site limit and a 100 GB/month soft bandwidth limit; the exported `out/` is ~65 MB including 122 OG cards, icons and screenshots (the precache itself is ~18.7 MB stored) and cache hits keep bandwidth low.

### Post-deploy checklist (PWA release gate)

- [ ] `npm run build` passes (validate + PWA gate)
- [ ] `npm run test:pwa` passes
- [ ] `curl -I /sw.js` → `Cache-Control: no-cache`; manifest → `no-cache`
- [ ] Lighthouse: installable, offline works, PWA checks pass
- [ ] Install once (Chrome/Edge/Android), disable network, open a tool → works
- [ ] Install banner appears once, dismissible, hidden in standalone; iOS hint works in Safari
- [ ] Rich Results Test passes for a tool page (SoftwareApplication, FAQ, HowTo, Breadcrumbs)
- [ ] `/sitemap.xml`, `/robots.txt`, `/llms.txt` resolve
- [ ] `/hi/` and all nine `/hi/tools/<category>/` hubs render in Hindi with `lang="hi"` and `hreflang` alternates (English ↔ Hindi switcher works)
- [ ] Share target: install the PWA, share an image/PDF to Toolbox → `/share-target/` lists it, a recommendation opens the tool with the file loaded (and shared text/URL suggestions appear)
- [ ] Toolbox Pro: with `PRO_PUBLIC_KEY` + `PRO_CHECKOUT_URL` configured, `/pro/` shows the Buy link; a minted key activates, hides the banner across pages and survives reload; Remove licence restores it
- [ ] Google Analytics 4: with the `GA_MEASUREMENT_ID` secret set and the deploy re-run, DevTools → Network shows a request to `googletagmanager.com/gtag/js?id=G-…` and GA4 Realtime shows a `page_view` (and `tool_used` after using a tool); a build without the secret requests no Google script; with Global Privacy Control / Do Not Track enabled, no Google script loads

---

## Roadmap

- **Phase 1 ✅:** 40 tools — text (10), developer (12), image (6), calculators (8), generators (4).
- **Phase 2 ✅:** 32 tools — 8 converters, 6 calculators, 4 image tools, 5 PDF tools, 4 text tools and 5 developer tools; activated the **PDF** and **Converters** hubs. 72 tools.
- **Phase 3 ✅:** 32 tools — 3 advanced PDF tools, 4 converters, 3 CSS generators, 5 code formatters, 1 barcode generator, 7 file utilities and 9 date & time tools; activated the **Files** and **Date & Time** hubs. **104 tools — the full PRD inventory — across all 9 categories.**
- **Phase 4 ✅ (branch `phase-4`):** PWA share target + file handlers (`/share-target/`, local inbox, tool handoff), Hindi core pages + localized shell (`/hi/`, hreflang, `nameHi`/`descriptionHi` for every tool), offline-verified Toolbox Pro licences and `/pro/`, content refresh, and a 4 MB precache budget. Still 104 tools.
- **Phase 5 ✅ (branch `feature/developer-tools-expansion`):** 8 developer tools from gap analysis — Cron Expression Generator, JSON to YAML, JSON Schema Generator, JSON Diff Checker, JSONPath Tester, Number Base Converter, HTTP Status Code Lookup, Color Contrast Checker → **112 tools (33 developer)**.
- **Personal tools ✅ (branch `feature/pin-tools-tool-history`):** Pin Tools (up to 12, pinned cards + tool-page toggle) and Tool History (last 20 used tools, "Recently used" pills + Clear history) — both stored only in `localStorage`, shown on the homepage and `/tools/`, synced across tabs.
- **Phase 6 (next ideas):** Hindi tool interfaces and long-form copy (tool-by-tool), share-target accept lists for more formats, Pro tiers beyond the house-banner removal, richer offline hub pages, and a more granular precache split if the inventory grows.

## Assumptions & caveats

- **Domain:** `https://toolbox.example` until `NEXT_PUBLIC_SITE_URL` is set (the GitHub Pages workflow passes `https://parenthesis-in.github.io/toolbox` + `NEXT_PUBLIC_BASE_PATH=/toolbox`).
- **Salary calculator:** an illustration for FY 2025-26 (AY 2026-27), new tax regime, salaried employees, with documented assumptions (basic = 50% of CTC, HRA = 50% of basic, PF 12%, professional tax ₹2,400/yr, standard deduction ₹75,000, section 87A rebate, 4% cess). It is not tax advice and should be reviewed when tax law changes.
- **GST, EMI and other calculators** show their formulas and assumptions in the UI.
- **`lastmod`** in the sitemap comes from each tool's `lastUpdated` field (bump it when content changes); core pages (home, `/tools/`, about, privacy, Pro, Hindi pages) use the latest of those and `SITE.lastUpdated` (currently `2026-12-29`). It does not read git history.
- **CSP** allows inline scripts (see notes above); revisit with hashed/nonce-based CSP if you move to a server/edge runtime.
- **Hindi scope (Phase 4):** `/hi/` pages (homepage, nine hubs, about, privacy, terms, offline) and the shell are Hindi; tool interfaces and tool copy are English. The Hindi privacy and terms pages note that the English version prevails.
- **Toolbox Pro (Phase 4):** a licence removes the house banner on the browser where it is activated; it does not change any tool. Signing keys and the payment link are deployment configuration — `npm run pro:keygen` / `npm run pro:mint` are the only tooling, and nothing is validated on a server. Without `PRO_PUBLIC_KEY` the page reports that activation is not configured; without `PRO_CHECKOUT_URL` it reports that checkout is not connected.
- **Share target / file handlers (Phase 4):** installability and a first online visit (so the service worker is active) are required for sharing; Web Share Target is available in Chromium-based browsers/Android, while `launchQueue` file handling is desktop Chromium. Shared files stay in the browser's local inbox cache and never cross the network.
- **Precache (Phase 4/5):** the budget is 4 MB gzip (`BUDGET_KB` in `scripts/postbuild.ts`); the 112-tool reference build uses ≈ 3.89 MB (about 210 KB headroom). Adding more pages will require raising the budget again or moving pages to runtime caching.
- **Phase 5 tools:** chosen from a survey of common online developer utilities (no PRD list existed for them); all run client-side with no new dependencies — JSONPath uses a hand-written safe evaluator rather than `eval`, JSON → YAML uses the existing `js-yaml` v5, number conversion uses BigInt, and the HTTP status data follows IANA/RFC 9110 with older aliases noted.
- **Service-worker updates on GitHub Pages + Cloudflare:** GitHub Pages ignores `public/_headers`, so `/sw.js` is served with a cacheable `Cache-Control` and Cloudflare caches it at the edge. The deploy workflow passes a unique `NEXT_PUBLIC_BUILD_ID` (`<sha>-<run_id>-<attempt>`) so pages register `/sw.js?v=<build>` and every deploy bypasses any previously cached worker; for maximum hygiene you can also add a Cloudflare Cache Rule that bypasses cache for `/sw.js` and `/manifest.webmanifest`.
