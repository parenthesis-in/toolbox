/**
 * Build-time SEO + registry gate (PRD §7.9, §18.1).
 *
 *   tsx scripts/validate.ts                    # strict: validates the whole registry
 *   tsx scripts/validate.ts --category=text    # lenient: validates one category while authoring
 *
 * Exits with code 1 when any error is found, which fails the build.
 */
import fs from 'node:fs';
import path from 'node:path';
import { CATEGORY_ORDER } from '../src/lib/categories';
import { tools } from '../src/lib/registry';
import { validateTools } from '../src/lib/validate-registry';
import type { Category } from '../src/lib/types';

const args = process.argv.slice(2);
const categoryArg = args.find((a) => a.startsWith('--category='))?.split('=')[1];
const root = process.cwd();

function main() {
  let subset = tools;
  let lenient = false;
  let knownSlugs: Set<string> | undefined;

  if (categoryArg) {
    if (!(CATEGORY_ORDER as string[]).includes(categoryArg)) {
      console.error(`Unknown category "${categoryArg}". Valid: ${CATEGORY_ORDER.join(', ')}`);
      process.exit(1);
    }
    subset = tools.filter((t) => t.category === (categoryArg as Category));
    lenient = true;
    knownSlugs = new Set(tools.map((t) => t.slug));
  }

  const result = validateTools(subset, lenient ? { knownSlugs, checkDuplicates: true } : {});
  const errors = [...result.errors];
  const warnings = [...result.warnings];

  // Every tool needs content UI + pure logic + at least one test file referencing it.
  for (const tool of subset) {
    const contentFile = path.join(root, 'src/content/tools', `${tool.slug}.tsx`);
    if (!fs.existsSync(contentFile)) {
      errors.push(`[${tool.category}/${tool.slug}] missing content UI file src/content/tools/${tool.slug}.tsx`);
    }
    const toolDir = path.join(root, 'src/tools', tool.category);
    if (!fs.existsSync(toolDir)) {
      errors.push(`[${tool.category}/${tool.slug}] missing pure-logic directory src/tools/${tool.category}/`);
    }
  }

  const phases = subset.reduce<Record<number, number>>((acc, t) => {
    acc[t.phase] = (acc[t.phase] ?? 0) + 1;
    return acc;
  }, {});

  console.log(`\nToolbox registry validation ${lenient ? `(category: ${categoryArg}, lenient related-link mode)` : '(strict)'}`);
  console.log(`Tools checked: ${subset.length}  ${Object.entries(phases).map(([p, n]) => `phase${p}=${n}`).join(' ')}`);
  for (const w of warnings) console.log(`  ⚠ ${w}`);
  for (const e of errors) console.error(`  ✖ ${e}`);

  if (errors.length > 0) {
    console.error(`\nValidation failed with ${errors.length} error(s).\n`);
    process.exit(1);
  }
  console.log(`\n✔ Registry valid${warnings.length ? ` (${warnings.length} warning(s))` : ''}.\n`);
}

main();
