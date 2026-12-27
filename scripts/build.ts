/**
 * Runs `next build` (static export) from a clean state.
 *
 * Next 15's static export occasionally aborts under parallel prerendering with
 * transient invariants such as "no direct app page entry found for /about" or a
 * missing chunk in webpack-runtime, even though the code is fine — an immediate
 * clean retry always succeeds. This wrapper retries once, then reports failure.
 *
 *   npm run build   →   validate (prebuild) → tsx scripts/build.ts → tsx scripts/postbuild.ts
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { tools } from '../src/lib/registry';
import { toSummary } from '../src/lib/types';

const root = process.cwd();
const nextBin = path.join(root, 'node_modules', 'next', 'dist', 'bin', 'next');

function clean(): void {
  fs.rmSync(path.join(root, '.next'), { recursive: true, force: true });
  fs.rmSync(path.join(root, 'out'), { recursive: true, force: true });
}

function runNextBuild(): number {
  const result = spawnSync(process.execPath, [nextBin, 'build'], { cwd: root, stdio: 'inherit' });
  return result.status ?? 1;
}

/**
 * pdf.js renders PDF previews in a same-origin worker. Keep the copy in
 * public/ in sync with the installed pdfjs-dist version before every build.
 */
function syncVendor(): void {
  const src = path.join(root, 'node_modules', 'pdfjs-dist', 'build', 'pdf.worker.min.mjs');
  const dest = path.join(root, 'public', 'pdf.worker.min.mjs');
  if (fs.existsSync(src)) fs.copyFileSync(src, dest);
}

/** Regenerate public/search-index.json from the registry so the typeahead index can never drift. */
function writeSearchIndex(): void {
  fs.writeFileSync(path.join(root, 'public', 'search-index.json'), JSON.stringify(tools.map(toSummary)), 'utf8');
}

syncVendor();
writeSearchIndex();
clean();
let code = runNextBuild();
if (code !== 0) {
  console.warn(
    '\n[next build] Attempt 1 failed — cleaning .next/ and out/ and retrying once. ' +
      '(Next 15 static export intermittently drops a page entry under parallel prerendering.)\n',
  );
  clean();
  code = runNextBuild();
}
process.exit(code);
