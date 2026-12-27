/**
 * Normalise NEXT_PUBLIC_BASE_PATH the same way src/lib/site.ts does
 * ("" for the domain root, or "/segment" without a trailing slash).
 */
function normalizeBasePath(value) {
  const trimmed = String(value || '').trim().replace(/\/+$/, '');
  if (!trimmed || trimmed === '/') return '';
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

const basePath = normalizeBasePath(process.env.NEXT_PUBLIC_BASE_PATH);

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  trailingSlash: true,
  // Sub-path deployments (GitHub Pages project sites, e.g. /toolbox) are supported:
  // Next prefixes routes and /_next assets automatically; hand-written URLs use withBase().
  basePath,
  images: { unoptimized: true },
  reactStrictMode: true,
  // Two root layouts ((en) and (hi)) power the Hindi core pages; global-not-found.tsx
  // provides the branded 404 document for unmatched URLs (exported as 404.html).
  experimental: { globalNotFound: true },
  poweredByHeader: false,
  eslint: { ignoreDuringBuilds: true },
};

export default nextConfig;
