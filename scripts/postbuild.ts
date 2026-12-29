/**
 * Post-build PWA pipeline (runs after `next build` with output: 'export').
 *
 *  1. Collects the precache manifest from the exported site:
 *       shell  — '/', '/tools/', '/offline/', '/offline.html', '/search-index.json',
 *                '/pro/', '/share-target/' and the Hindi core pages (Phase 4)
 *       pages  — every offlineCapable tool page (112)
 *       static — every /_next/static asset referenced by those pages
 *       img    — core icons + favicon + both banner creatives
 *  2. Fails the build when the precache exceeds the 4 MB gzip budget (raised from 3 MB
 *     in Phase 4 — see BUDGET_KB; covers 112 tools plus the Hindi core pages).
 *  3. Generates out/sw.js from scripts/sw-template.js with a content-hash version.
 *  4. Validates the PWA release gate (manifest, icons, screenshots, headers,
 *     pages, sitemap/robots/llms.txt) and writes out/precache-report.json.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { getActiveCategories } from '../src/lib/categories';
import { getOfflineTools, getPhase1Tools, tools } from '../src/lib/registry';
import { BASE_PATH, absUrl, toolUrl, withBase } from '../src/lib/site';

const root = process.cwd();
const out = path.join(root, 'out');
/**
 * Precache budget (Phase 4 reshape): 4 MB gzip transfer. Phase 3 already used ~2.99 MB
 * for 104 tool pages in Phase 3, so the Phase 4 core pages (/pro/, /share-target/ and the 14 Hindi
 * shell/hub/static pages) no longer fit under 3 MB. Raising the ceiling keeps every tool
 * page offline from first install and keeps the download to a one-time ~3.3 MB transfer.
 */
const BUDGET_KB = 4096;
const BUDGET_BYTES = BUDGET_KB * 1024;
const errors: string[] = [];

function fail(message: string): void {
  errors.push(message);
}

/**
 * Map a public URL (already prefixed with the deployment sub-path, e.g. "/toolbox/tools/")
 * to its file inside out/ (Next copies public/ and the export to the output root; the
 * sub-path only exists in the served URL, not in the folder layout).
 */
function urlToFile(url: string): string {
  let clean = decodeURIComponent(url.split('?')[0]);
  if (BASE_PATH && (clean === BASE_PATH || clean.startsWith(`${BASE_PATH}/`))) {
    clean = clean.slice(BASE_PATH.length) || '/';
  }
  if (clean === '/') return path.join(out, 'index.html');
  if (clean.endsWith('/')) return path.join(out, clean.slice(1), 'index.html');
  return path.join(out, clean.slice(1));
}

function fileSize(url: string): number {
  const file = urlToFile(url);
  return fs.existsSync(file) ? fs.statSync(file).size : 0;
}

/** Transfer size of a precache entry (what the browser downloads at install time). */
function gzipSize(url: string): number {
  const file = urlToFile(url);
  if (!fs.existsSync(file)) return 0;
  return zlib.gzipSync(fs.readFileSync(file), { level: 9 }).length;
}

function collectStaticRefs(html: string): string[] {
  const refs = new Set<string>();
  // Matches /_next/static/... at the root and sub-path prefixed variants (/toolbox/_next/static/...).
  // Quote-delimited (not parenthesis-delimited) on purpose: with the (en)/(hi) root layouts the
  // chunk URLs contain literal parentheses — /_next/static/chunks/app/(en)/… — which must be
  // collected so every precached page also works offline (Phase 4).
  const re = /["']([^"'\s?#]*\/_next\/static\/[^"'\s?#]+?\.(?:js|css|woff2?|wasm))["']/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html))) refs.add(match[1]);
  return [...refs];
}

function pngSize(file: string): { width: number; height: number } | null {
  try {
    const buf = fs.readFileSync(file);
    if (buf.length < 24 || buf.toString('ascii', 1, 4) !== 'PNG') return null;
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  } catch {
    return null;
  }
}

function checkSize(declared: string, file: string, label: string): void {
  if (!fs.existsSync(file)) {
    fail(`${label}: file missing at ${path.relative(out, file)}`);
    return;
  }
  const size = pngSize(file);
  if (!size) {
    fail(`${label}: not a valid PNG (${path.relative(out, file)})`);
    return;
  }
  const actual = `${size.width}x${size.height}`;
  if (actual !== declared) fail(`${label}: declared ${declared} but PNG is ${actual}`);
}

function validateManifest(): void {
  const manifestPath = path.join(out, 'manifest.webmanifest');
  if (!fs.existsSync(manifestPath)) {
    fail('manifest.webmanifest is missing from out/');
    return;
  }
  let manifest: Record<string, any>;
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  } catch (error) {
    fail(`manifest.webmanifest is not valid JSON: ${(error as Error).message}`);
    return;
  }

  const required = ['id', 'name', 'short_name', 'description', 'start_url', 'scope', 'display', 'theme_color', 'background_color', 'lang', 'dir'];
  for (const field of required) {
    if (!manifest[field]) fail(`manifest.webmanifest: missing "${field}"`);
  }
  if (manifest.start_url !== withBase('/?source=pwa')) fail(`manifest: start_url should be "${withBase('/?source=pwa')}" (got ${manifest.start_url})`);
  if (manifest.scope !== withBase('/')) fail(`manifest: scope should be "${withBase('/')}" (got ${manifest.scope})`);
  if (manifest.display !== 'standalone') fail('manifest: display should be "standalone"');
  if (manifest.id !== withBase('/?source=pwa')) fail(`manifest: id should be "${withBase('/?source=pwa')}" (got ${manifest.id})`);
  if (BASE_PATH) {
    for (const icon of manifest.icons ?? []) {
      if (!String(icon.src).startsWith(`${BASE_PATH}/`)) fail(`manifest icon ${icon.src} is missing the base path ${BASE_PATH}`);
    }
  }
  if (!Array.isArray(manifest.categories) || !manifest.categories.includes('utilities')) {
    fail('manifest: categories should include "utilities"');
  }

  const icons: Array<{ src: string; sizes: string; type?: string; purpose?: string }> = manifest.icons ?? [];
  const anySizes = new Set(icons.filter((i) => (i.purpose ?? 'any').includes('any')).map((i) => i.sizes));
  for (const size of ['48x48', '72x72', '96x96', '128x128', '144x144', '192x192', '256x256', '384x384', '512x512']) {
    if (!anySizes.has(size)) fail(`manifest: missing "any" icon at ${size}`);
  }
  if (!icons.some((i) => (i.purpose ?? '').includes('maskable') && i.sizes === '512x512')) {
    fail('manifest: missing 512x512 maskable icon');
  }
  for (const icon of icons) checkSize(icon.sizes, urlToFile(icon.src), `manifest icon ${icon.src}`);

  const screenshots: Array<{ src: string; sizes: string; form_factor?: string }> = manifest.screenshots ?? [];
  if (!screenshots.some((s) => s.form_factor === 'wide' && s.sizes === '1280x720')) fail('manifest: missing wide 1280x720 screenshot');
  if (!screenshots.some((s) => s.form_factor === 'narrow' && s.sizes === '720x1280')) fail('manifest: missing narrow 720x1280 screenshot');
  for (const shot of screenshots) checkSize(shot.sizes, urlToFile(shot.src), `manifest screenshot ${shot.src}`);

  for (const shortcut of manifest.shortcuts ?? []) {
    const target = urlToFile(String(shortcut.url).split('?')[0]);
    if (!fs.existsSync(target)) fail(`manifest shortcut "${shortcut.name}" points to a missing page: ${shortcut.url}`);
    for (const icon of shortcut.icons ?? []) checkSize(icon.sizes, urlToFile(icon.src), `shortcut icon ${icon.src}`);
  }

  // Phase 4: Web Share Target + File Handling registrations.
  const shareTarget = manifest.share_target as
    | { action?: string; method?: string; enctype?: string; params?: { files?: Array<{ name?: string; accept?: string[] }> } }
    | undefined;
  if (!shareTarget) {
    fail('manifest: share_target is missing');
  } else {
    if (shareTarget.action !== withBase('/share-target/')) {
      fail(`manifest: share_target.action should be "${withBase('/share-target/')}" (got ${shareTarget.action})`);
    }
    if (String(shareTarget.method).toUpperCase() !== 'POST') fail('manifest: share_target.method should be POST');
    if (shareTarget.enctype !== 'multipart/form-data') fail('manifest: share_target.enctype should be multipart/form-data');
    const files = shareTarget.params?.files;
    const list = Array.isArray(files) ? files : files ? [files] : [];
    if (list.length === 0 || !list[0]?.name) fail('manifest: share_target.params.files is missing');
    if (list.some((f) => !Array.isArray(f.accept) || f.accept.length < 6)) {
      fail('manifest: share_target.params.files[].accept should list the supported MIME types');
    }
  }
  const fileHandlers = manifest.file_handlers as Array<{ action?: string; accept?: Record<string, string[]> }> | undefined;
  if (!Array.isArray(fileHandlers) || fileHandlers.length === 0) {
    fail('manifest: file_handlers is missing');
  } else {
    for (const handler of fileHandlers) {
      if (!handler.action || !handler.action.startsWith(withBase('/share-target/'))) {
        fail(`manifest: file_handlers action should point to /share-target/ (got ${handler.action})`);
      }
      if (!handler.accept || !handler.accept['application/pdf'] || !handler.accept['image/*']) {
        fail('manifest: file_handlers accept should cover PDF and image files');
      }
    }
  }
}

function checkHeaders(): void {
  const file = path.join(out, '_headers');
  if (!fs.existsSync(file)) {
    fail('_headers is missing from out/');
    return;
  }
  const text = fs.readFileSync(file, 'utf8');
  if (!/\/sw\.js\s*\n\s*Cache-Control:\s*no-cache/i.test(text)) fail('_headers: /sw.js must be served with Cache-Control: no-cache');
  if (!/\/manifest\.webmanifest\s*\n\s*Cache-Control:\s*no-cache/i.test(text)) fail('_headers: /manifest.webmanifest must be served no-cache');
  if (!/Content-Security-Policy:/i.test(text)) fail('_headers: Content-Security-Policy is missing');
  if (!/Cross-Origin-Embedder-Policy:\s*require-corp/i.test(text)) fail('_headers: Cross-Origin-Embedder-Policy is missing');
}

function main(): void {
  if (!fs.existsSync(out)) {
    console.error('✖ out/ does not exist — run `next build` first.');
    process.exit(1);
  }

  const offlineTools = getOfflineTools();
  const phase1 = getPhase1Tools();
  const activeCategories = getActiveCategories(tools);

  // --- 1. Precache lists -------------------------------------------------
  // /search-index.json: the typeahead's slim tool index, precached once so header search works offline too.
  // Phase 4 adds the Pro page, the share-target landing page and the Hindi core pages
  // (homepage, nine category hubs, about, privacy, terms, offline) to the app-shell bucket
  // so they also work offline right after install.
  // Every precached URL already carries the deployment sub-path (empty at the domain root).
  const extraCorePaths = [
    '/pro/',
    '/share-target/',
    '/hi/',
    ...activeCategories.map((c) => `/hi/tools/${c.slug}/`),
    '/hi/about/',
    '/hi/privacy/',
    '/hi/terms/',
    '/hi/offline/',
  ];
  const shellUrls = ['/', '/tools/', '/offline/', '/offline.html', '/search-index.json', ...extraCorePaths].map((u) => withBase(u));
  // Only tool pages go in the pages bucket. Category hubs (and /tools/, /hi/…) are
  // runtime-cached on first visit by the network-first navigation handler, and an
  // unvisited hub falls back to the precached /offline/ page (which lists every tool).
  const pageUrls = offlineTools.map((t) => withBase(toolUrl(t.category, t.slug)));
  const imgUrls = [
    '/favicon.svg',
    '/icons/icon-192.png',
    '/icons/icon-512.png',
    '/icons/maskable-192.png',
    '/icons/maskable-512.png',
    '/icons/apple-touch-icon.png',
    // Banner shown on every page: precache both WebP creatives (wide for ≥ 640 px,
    // tall poster for phones) so the right one also renders on the /offline/ page
    // without a connection (~83 KB total).
    '/banners/quieter-corner-desktop.webp',
    '/banners/quieter-corner-mobile.webp',
  ].map((u) => withBase(u));

  // HTML pages that are precached → collect every /_next/static asset they reference.
  const staticSet = new Set<string>();
  for (const url of [...shellUrls.filter((u) => u !== withBase('/offline.html')), ...pageUrls]) {
    const file = urlToFile(url);
    if (!fs.existsSync(file)) {
      fail(`precache page missing from build output: ${url} (${path.relative(root, file)})`);
      continue;
    }
    for (const ref of collectStaticRefs(fs.readFileSync(file, 'utf8'))) staticSet.add(ref);
  }
  // Tool UI chunks: every Phase 1 tool's lazily-loaded interface chunk is small
  // (a few KB) and is precached so the tool works offline immediately after
  // install, even if the visitor never opened that tool online. Heavy libraries
  // pulled in with nested dynamic import() (marked, qrcode, papaparse,
  // browser-image-compression) are NOT in this list — they stay runtime-cached
  // on first use via the "toolbox-chunks" cache.
  const loadableManifestPath = path.join(root, '.next/react-loadable-manifest.json');
  if (!fs.existsSync(loadableManifestPath)) {
    fail('.next/react-loadable-manifest.json is missing — cannot locate tool UI chunks for precaching');
  } else {
    const loadable = JSON.parse(fs.readFileSync(loadableManifestPath, 'utf8')) as Record<
      string,
      { files?: string[] }
    >;
    for (const tool of phase1) {
      const suffix = `-> ./tools/${tool.slug}`;
      const key = Object.keys(loadable).find((k) => k.replace(/\\/g, '/').endsWith(suffix));
      const files = (key ? loadable[key]?.files : undefined) ?? [];
      const jsFiles = files.filter((f) => f.endsWith('.js'));
      if (jsFiles.length === 0) {
        fail(`no tool UI chunk found for "${tool.slug}" in react-loadable-manifest.json`);
        continue;
      }
      for (const file of jsFiles) {
        const url = withBase(`/_next/${file.replace(/^\/+/, '')}`);
        staticSet.add(url);
        if (!fs.existsSync(urlToFile(url))) fail(`tool UI chunk for "${tool.slug}" missing from export: ${url}`);
      }
    }
  }

  const staticUrls = [...staticSet].sort();
  for (const url of staticUrls) {
    if (!fs.existsSync(urlToFile(url))) fail(`static asset referenced by a precached page is missing: ${url}`);
  }
  for (const url of [...shellUrls, ...pageUrls, ...imgUrls]) {
    if (!fs.existsSync(urlToFile(url))) fail(`precache entry missing from build output: ${url}`);
  }

  const allPrecacheUrls = [...new Set([...shellUrls, ...pageUrls, ...staticUrls, ...imgUrls])];
  const sizes: Record<string, number> = Object.fromEntries(allPrecacheUrls.map((u) => [u, fileSize(u)]));
  const gzSizes: Record<string, number> = Object.fromEntries(allPrecacheUrls.map((u) => [u, gzipSize(u)]));
  const totalBytes = Object.values(sizes).reduce((a, b) => a + b, 0);
  const totalGzipBytes = Object.values(gzSizes).reduce((a, b) => a + b, 0);

  // --- 2. Budget gate ----------------------------------------------------
  // The gate measures transfer size (gzip), i.e. what the browser actually
  // downloads when installing the PWA. Stored (decoded) bytes are reported too.
  if (totalGzipBytes > BUDGET_BYTES) {
    fail(
      `precache transfer size is ${(totalGzipBytes / 1024 / 1024).toFixed(2)} MB gzip — over the ${BUDGET_KB / 1024} MB budget. ` +
        'Trim page HTML or move assets out of precache (BUDGET_KB in scripts/postbuild.ts).',
    );
  }

  // --- 3. Version + service worker --------------------------------------
  const hash = crypto.createHash('sha256');
  for (const url of [...allPrecacheUrls].sort()) {
    hash.update(url);
    const file = urlToFile(url);
    if (fs.existsSync(file)) hash.update(fs.readFileSync(file));
  }
  const version = hash.digest('hex').slice(0, 10);

  const template = fs.readFileSync(path.join(root, 'scripts/sw-template.js'), 'utf8');
  const sw = template
    .replace('__TOOLBOX_VERSION__', version)
    .replace('__TOOLBOX_BASE__', JSON.stringify(BASE_PATH))
    .replace('__TOOLBOX_PRECACHE_SHELL__', JSON.stringify(shellUrls))
    .replace('__TOOLBOX_PRECACHE_PAGES__', JSON.stringify(pageUrls))
    .replace('__TOOLBOX_PRECACHE_STATIC__', JSON.stringify(staticUrls))
    .replace('__TOOLBOX_PRECACHE_IMG__', JSON.stringify(imgUrls));
  if (/__TOOLBOX_[A-Z_]+__/.test(sw)) fail('sw.js still contains unreplaced template placeholders');
  fs.writeFileSync(path.join(out, 'sw.js'), sw, 'utf8');

  // --- 4. PWA release-gate checks ---------------------------------------
  validateManifest();
  checkHeaders();

  for (const tool of phase1) {
    const file = urlToFile(toolUrl(tool.category, tool.slug));
    if (!fs.existsSync(file)) fail(`Phase 1 tool page missing from export: ${toolUrl(tool.category, tool.slug)}`);
  }
  const requiredOutputs = [
    'offline/index.html',
    '404.html',
    'llms.txt',
    'robots.txt',
    'sitemap.xml',
    'about/index.html',
    'privacy/index.html',
    'terms/index.html',
    'pro/index.html',
    'share-target/index.html',
    'hi/index.html',
    'hi/about/index.html',
    'hi/privacy/index.html',
    'hi/terms/index.html',
    'hi/offline/index.html',
    ...activeCategories.map((c) => `hi/tools/${c.slug}/index.html`),
  ];
  for (const required of requiredOutputs) {
    if (!fs.existsSync(path.join(out, required))) fail(`required output missing: out/${required}`);
  }

  const sitemapFile = path.join(out, 'sitemap.xml');
  if (fs.existsSync(sitemapFile)) {
    const sitemap = fs.readFileSync(sitemapFile, 'utf8');
    for (const tool of phase1) {
      const loc = absUrl(toolUrl(tool.category, tool.slug));
      if (!sitemap.includes(`${loc}<`)) fail(`sitemap.xml is missing tool page ${loc}`);
    }
    if (sitemap.includes(`${withBase('/offline/')}<`)) fail('sitemap.xml must not include /offline/');
    if (sitemap.includes(`${withBase('/terms/')}<`)) fail('sitemap.xml must not include /terms/');
    if (sitemap.includes(`${withBase('/share-target/')}<`)) fail('sitemap.xml must not include /share-target/ (noindex utility page)');
    if (sitemap.includes(`${withBase('/hi/offline/')}<`)) fail('sitemap.xml must not include /hi/offline/');
    if (sitemap.includes(`${withBase('/hi/terms/')}<`)) fail('sitemap.xml must not include /hi/terms/');
    for (const core of ['/hi/', '/hi/about/', '/hi/privacy/', ...activeCategories.map((c) => `/hi/tools/${c.slug}/`)]) {
      if (!sitemap.includes(`${absUrl(core)}<`)) fail(`sitemap.xml is missing Hindi page ${absUrl(core)}`);
    }
    if (!sitemap.includes(`${absUrl('/pro/')}<`)) fail('sitemap.xml is missing /pro/');
  }
  const robotsFile = path.join(out, 'robots.txt');
  if (fs.existsSync(robotsFile)) {
    const robots = fs.readFileSync(robotsFile, 'utf8');
    if (!robots.includes('Sitemap:')) fail('robots.txt does not declare a Sitemap');
    if (!robots.includes('/404.html')) fail('robots.txt should disallow /404.html');
  }
  const llmsFile = path.join(out, 'llms.txt');
  if (fs.existsSync(llmsFile)) {
    const llms = fs.readFileSync(llmsFile, 'utf8');
    for (const tool of phase1) {
      if (!llms.includes(toolUrl(tool.category, tool.slug))) fail(`llms.txt is missing ${tool.name}`);
    }
  }

  // --- 4b. Base-path fix-ups for the static offline fallback -------------
  // public/offline.html is authored with root-relative links; under a sub-path deployment
  // rewrite its href/src/srcset so the ultimate fallback points at the right URLs.
  if (BASE_PATH) {
    const offlineFile = path.join(out, 'offline.html');
    if (fs.existsSync(offlineFile)) {
      const html = fs.readFileSync(offlineFile, 'utf8');
      const patched = html.replace(/(\s(?:href|src|srcset|content)=")\/(?!\/)/g, `$1${BASE_PATH}/`);
      fs.writeFileSync(offlineFile, patched, 'utf8');
    }
  }

  // --- 5. Report ---------------------------------------------------------
  const perGroup = (keys: string[]) =>
    keys.reduce(
      (acc, url) => ({ stored: acc.stored + sizes[url], gzip: acc.gzip + gzSizes[url] }),
      { stored: 0, gzip: 0 },
    );
  const report = {
    version,
    basePath: BASE_PATH || '/',
    generatedAt: new Date().toISOString(),
    budgetBytes: BUDGET_BYTES,
    budgetMetric: 'gzip transfer size of precache entries (what the browser downloads at install)',
    totalGzipBytes,
    totalGzipKB: Math.round((totalGzipBytes / 1024) * 10) / 10,
    totalStoredBytes: totalBytes,
    totalStoredKB: Math.round((totalBytes / 1024) * 10) / 10,
    groups: {
      shell: perGroup(shellUrls),
      pages: perGroup(pageUrls),
      static: perGroup(staticUrls),
      img: perGroup(imgUrls),
    },
    counts: {
      shell: shellUrls.length,
      pages: pageUrls.length,
      static: staticUrls.length,
      img: imgUrls.length,
      offlineToolPages: offlineTools.length,
      phase1Tools: phase1.length,
    },
    precache: { shell: shellUrls, pages: pageUrls, static: staticUrls, img: imgUrls },
  };
  fs.writeFileSync(path.join(out, 'precache-report.json'), JSON.stringify(report, null, 2), 'utf8');

  console.log('\nToolbox post-build PWA report');
  console.log(`  SW version:   ${version}  (base path: ${BASE_PATH || '/'})`);
  console.log(`  Precache:     ${report.totalGzipKB} KB gzip transfer / ${BUDGET_BYTES / 1024} KB budget (stored on device: ${Math.round(totalBytes / 1024)} KB)`);
  for (const [group, urls] of Object.entries({ shell: shellUrls, pages: pageUrls, static: staticUrls, img: imgUrls })) {
    const g = report.groups[group as keyof typeof report.groups];
    const extra =
      group === 'shell'
        ? ` (app shell + ${extraCorePaths.length} core pages)`
        : group === 'pages'
          ? ` (${offlineTools.length} offline tool pages)`
          : '';
    console.log(`    ${group.padEnd(6)} ${String(urls.length).padStart(3)} files · ${Math.round(g.gzip / 1024)} KB gzip · ${Math.round(g.stored / 1024)} KB stored${extra}`);
  }

  if (errors.length > 0) {
    console.error(`\nPWA gate failed with ${errors.length} error(s):`);
    for (const error of errors) console.error(`  ✖ ${error}`);
    process.exit(1);
  }
  console.log('\n✔ PWA gate passed: manifest, icons, screenshots, headers, sw.js and sitemap verified.\n');
}

main();
