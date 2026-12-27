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
