/*
 * Toolbox service worker (PRD §11.3).
 * Generated at build time by scripts/postbuild.ts — edit scripts/sw-template.js instead.
 *
 * Works at the domain root (BASE = "") and under a sub-path (BASE = "/toolbox" on a
 * GitHub Pages project site): every precached URL is already prefixed, and app-relative
 * routing rules (offline fallback, manifest, /_next/static detection…) are evaluated
 * against the path with BASE stripped.
 *
 * Caches (all versioned, old versions pruned on activate):
 *   toolbox-shell-<v>   precached app shell HTML + core icons + search index
 *   toolbox-pages-<v>   precached tool pages + category hubs (+ pages visited at runtime)
 *   toolbox-static-<v>  precached, content-hashed /_next/static assets, including every tool UI
 *                       chunk (cache-first, immutable)
 *   toolbox-chunks-<v>  heavy libraries loaded with dynamic import() — marked, qrcode, papaparse,
 *                       pdf-lib, pdf.js, browser-image-compression, exifr, js-yaml
 *                       (stale-while-revalidate, cached on first use)
 *   toolbox-img-<v>     images, icons, OG cards, screenshots and banner creatives (cache-first)
 *   toolbox-inbox       share-target payloads (POSTed files/text from the OS share sheet),
 *                       stored locally until the /share-target/ page hands them to a tool.
 *                       Deliberately unversioned so pending shares survive worker updates.
 *
 * Navigation: network-first → cached page → /offline/ fallback.
 * Updates: the new worker waits until the page posts { type: 'SKIP_WAITING' }
 * (the "New version available — Refresh" toast), then claims clients.
 * Analytics and all cross-origin requests are never intercepted or cached.
 */

const VERSION = '__TOOLBOX_VERSION__';
/** Deployment sub-path: "" at the domain root, "/toolbox" on a GitHub Pages project site. */
const BASE = __TOOLBOX_BASE__;

const SHELL_CACHE = `toolbox-shell-${VERSION}`;
const PAGES_CACHE = `toolbox-pages-${VERSION}`;
const STATIC_CACHE = `toolbox-static-${VERSION}`;
const CHUNKS_CACHE = `toolbox-chunks-${VERSION}`;
const IMG_CACHE = `toolbox-img-${VERSION}`;
/** Persistent share inbox (Phase 4) — matches INBOX_CACHE in src/lib/shared-inbox.ts. */
const INBOX_CACHE = 'toolbox-inbox';
const EXPECTED_CACHES = new Set([SHELL_CACHE, PAGES_CACHE, STATIC_CACHE, CHUNKS_CACHE, IMG_CACHE, INBOX_CACHE]);
const SHARE_TARGET_PATH = '/share-target/';

const PRECACHE_SHELL = __TOOLBOX_PRECACHE_SHELL__;
const PRECACHE_PAGES = __TOOLBOX_PRECACHE_PAGES__;
const PRECACHE_STATIC = __TOOLBOX_PRECACHE_STATIC__;
const PRECACHE_IMG = __TOOLBOX_PRECACHE_IMG__;
const PRECACHE_STATIC_SET = new Set(PRECACHE_STATIC);

const OFFLINE_URL = `${BASE}/offline/`;
const OFFLINE_HTML = `${BASE}/offline.html`;
const NETWORK_ONLY_PREFIXES = ['/cdn-cgi/'];
const NETWORK_ONLY = new Set([
  '/sw.js',
  '/manifest.webmanifest',
  '/_headers',
  '/_redirects',
  '/sitemap.xml',
  '/robots.txt',
  '/llms.txt',
  '/precache-report.json',
]);

/**
 * App-relative path for a request URL, or null when it is outside this app's scope
 * (e.g. another project on <owner>.github.io when BASE = "/toolbox").
 */
function appPath(pathname) {
  if (!BASE) return pathname;
  if (pathname === BASE || pathname === `${BASE}/`) return '/';
  if (pathname.startsWith(`${BASE}/`)) return pathname.slice(BASE.length);
  return null;
}

/* ------------------------------------------------------------------ */
/* Install: precache the app shell, launch tool pages and core assets  */
/* ------------------------------------------------------------------ */

async function precache(cacheName, urls) {
  if (!urls || urls.length === 0) return;
  const cache = await caches.open(cacheName);
  const requests = urls.map((url) => new Request(url, { cache: 'reload' }));
  await cache.addAll(requests);
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const results = await Promise.allSettled([
        precache(SHELL_CACHE, PRECACHE_SHELL),
        precache(PAGES_CACHE, PRECACHE_PAGES),
        precache(STATIC_CACHE, PRECACHE_STATIC),
        precache(IMG_CACHE, PRECACHE_IMG),
      ]);
      const failed = results.filter((r) => r.status === 'rejected');
      if (failed.length > 0) {
        // A failed precache must fail the install so a partial cache never activates.
        throw failed[0].reason;
      }
    })(),
  );
});

/* ------------------------------------------------------------------ */
/* Activate: prune old Toolbox caches, take control of open pages      */
/* ------------------------------------------------------------------ */

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith('toolbox-') && !EXPECTED_CACHES.has(key))
          .map((key) => caches.delete(key)),
      );
      // Open every bucket up front so the chunks and inbox caches exist (empty) before
      // their first runtime use — makes cache inspection predictable.
      await Promise.all([...EXPECTED_CACHES].map((name) => caches.open(name)));
      await self.clients.claim();
    })(),
  );
});

/* ------------------------------------------------------------------ */
/* Messages: explicit opt-in to the new version                        */
/* ------------------------------------------------------------------ */

self.addEventListener('message', (event) => {
  const data = event.data;
  if (data && data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  if (data && data.type === 'GET_VERSION' && event.ports && event.ports[0]) {
    event.ports[0].postMessage({ version: VERSION });
  }
});

/* ------------------------------------------------------------------ */
/* Fetch strategies                                                    */
/* ------------------------------------------------------------------ */

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response && response.ok) {
    cache.put(request, response.clone()).catch(() => {});
  }
  return response;
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then((response) => {
      if (response && response.ok) {
        cache.put(request, response.clone()).catch(() => {});
      }
      return response;
    })
    .catch(() => null);

  if (cached) return cached;
  const response = await network;
  if (response) return response;
  return new Response('', { status: 504, statusText: 'Offline' });
}

/** Look up a cached HTML document for a navigation URL (keys include BASE). */
async function findCachedPage(url) {
  const pages = await caches.open(PAGES_CACHE);
  const shell = await caches.open(SHELL_CACHE);
  const pathname = url.pathname.endsWith('/') ? url.pathname : `${url.pathname}/`;
  const candidates = [url.origin + pathname];
  if (pathname !== `${BASE}/`) candidates.push(url.origin + pathname.slice(0, -1));
  if (pathname !== `${BASE}/index/`) candidates.push(url.origin + pathname + 'index.html');
  for (const candidate of candidates) {
    const hit = (await pages.match(candidate)) || (await shell.match(candidate));
    if (hit) return hit;
  }
  return null;
}

async function handleNavigate(request, url) {
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      // Runtime-cache HTML pages that were visited online (network-first cache).
      const pages = await caches.open(PAGES_CACHE);
      const isHtml = (response.headers.get('content-type') || '').includes('text/html');
      if (isHtml) {
        pages.put(url.origin + url.pathname, response.clone()).catch(() => {});
      }
    }
    return response;
  } catch (_) {
    const cached = await findCachedPage(url);
    if (cached) return cached;
    const pages = await caches.open(PAGES_CACHE);
    const shell = await caches.open(SHELL_CACHE);
    const offline =
      (await pages.match(OFFLINE_URL)) || (await shell.match(OFFLINE_URL)) || (await shell.match(OFFLINE_HTML));
    if (offline) return offline;
    return new Response(
      `<!doctype html><meta charset="utf-8"><title>Offline</title><h1>You are offline</h1><p>Reconnect to load this page, or open <a href="${BASE}/tools/">cached tools</a>.</p>`,
      { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
    );
  }
}

async function handleRscRequest(request) {
  // Soft navigations in the Next.js app router request an RSC payload. Try the
  // network first; when offline, fall back to a cached payload if we have one.
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      const cache = await caches.open(PAGES_CACHE);
      cache.put(request, response.clone()).catch(() => {});
    }
    return response;
  } catch (_) {
    const cache = await caches.open(PAGES_CACHE);
    const hit = await cache.match(request, { ignoreSearch: true });
    if (hit) return hit;
    return new Response('', { status: 504, statusText: 'Offline' });
  }
}

/* ------------------------------------------------------------------ */
/* Share target (Phase 4): POST /share-target/ from the OS share sheet  */
/* ------------------------------------------------------------------ */

/**
 * The Web Share Target API POSTs multipart form data (title, text, url and any shared
 * files) to /share-target/. A static host cannot answer a POST, so the service worker
 * stores the payload in the persistent `toolbox-inbox` cache (same layout as
 * src/lib/shared-inbox.ts) and redirects with 303 to the static /share-target/ page,
 * which shows the shared items and recommends tools. Nothing leaves the device.
 */
async function handleShareTarget(request, url) {
  const fallback = `${url.origin}${BASE}${SHARE_TARGET_PATH}`;
  try {
    const form = await request.formData();
    const title = String(form.get('title') || '').trim();
    const text = String(form.get('text') || '').trim();
    const sharedUrl = String(form.get('url') || '').trim();
    const candidates = [...form.getAll('shared_files'), ...form.getAll('files')];
    const files = candidates.filter(
      (entry) => entry && typeof entry === 'object' && typeof entry.arrayBuffer === 'function' && (entry.size > 0 || entry.name),
    );
    if (!title && !text && !sharedUrl && files.length === 0) {
      return Response.redirect(fallback, 303);
    }
    const id =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `share-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    const cache = await caches.open(INBOX_CACHE);
    const base = `${url.origin}${BASE}/__inbox/${id}`;
    const fileMeta = [];
    for (let i = 0; i < files.length; i += 1) {
      const file = files[i];
      const name = file.name || `file-${i}`;
      const type = file.type || 'application/octet-stream';
      await cache.put(
        `${base}/file/${i}`,
        new Response(file, {
          headers: { 'Content-Type': type, 'X-File-Name': encodeURIComponent(name) },
        }),
      );
      fileMeta.push({ name, type, size: typeof file.size === 'number' ? file.size : 0, slot: i });
    }
    const meta = { id, createdAt: Date.now(), title, text, url: sharedUrl, files: fileMeta };
    await cache.put(`${base}/meta`, new Response(JSON.stringify(meta), { headers: { 'Content-Type': 'application/json' } }));
    return Response.redirect(`${fallback}?inbox=${encodeURIComponent(id)}`, 303);
  } catch (_) {
    return Response.redirect(`${fallback}?error=share`, 303);
  }
}

/** `path` is the app-relative pathname (BASE already stripped). */
function isImageRequest(path) {
  return (
    /\.(?:png|jpe?g|webp|avif|gif|svg|ico)$/i.test(path) ||
    path.startsWith('/icons/') ||
    path.startsWith('/og/') ||
    path.startsWith('/screenshots/') ||
    path.startsWith('/banners/')
  );
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // Share target (Phase 4): a POST navigation to /share-target/ from the OS share sheet.
  // Intercepted before the GET-only gate below.
  if (request.method === 'POST' && url.origin === self.location.origin && appPath(url.pathname) === SHARE_TARGET_PATH) {
    event.respondWith(handleShareTarget(request, url));
    return;
  }

  if (request.method !== 'GET') return;

  // Never intercept cross-origin requests (analytics beacons, etc.).
  if (url.origin !== self.location.origin) return;

  const path = appPath(url.pathname);
  // Outside this app's scope (relevant under a sub-path deployment).
  if (path === null) return;
  if (NETWORK_ONLY_PREFIXES.some((prefix) => path.startsWith(prefix))) return;

  // 1. Navigations: network-first → cached page → offline fallback.
  if (request.mode === 'navigate') {
    event.respondWith(handleNavigate(request, url));
    return;
  }

  // 2. Next.js RSC / soft-navigation payloads.
  const isRsc = path.endsWith('/index.txt') || url.searchParams.has('_rsc') || request.headers.get('RSC') === '1';
  if (isRsc) {
    event.respondWith(handleRscRequest(request));
    return;
  }

  // 3. Service worker, manifest and crawler files: always go to the network.
  if (NETWORK_ONLY.has(path)) {
    event.respondWith(fetch(request).catch(() => caches.match(request)));
    return;
  }

  // 4. Content-hashed static assets (precache URLs and paths include BASE).
  if (path.startsWith('/_next/static/')) {
    if (PRECACHE_STATIC_SET.has(url.pathname)) {
      event.respondWith(cacheFirst(request, STATIC_CACHE));
    } else {
      // Tool UI chunks and heavy libraries: cached on first use, then served offline.
      event.respondWith(staleWhileRevalidate(request, CHUNKS_CACHE));
    }
    return;
  }

  // 5. Images, icons, OG cards, screenshots and banners: cache-first.
  if (isImageRequest(path)) {
    event.respondWith(cacheFirst(request, IMG_CACHE));
    return;
  }

  // 6. Everything else on this origin (search index, worker script, pdf.js worker…):
  //    stale-while-revalidate in the shell cache.
  event.respondWith(staleWhileRevalidate(request, SHELL_CACHE));
});
