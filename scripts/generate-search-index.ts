/**
 * Writes public/search-index.json — the slim ToolSummary list used by the
 * header search typeahead. Generated from the registry so it can never drift.
 *
 * Keeping the index in a separate JSON file (fetched on first search use and
 * precached once by the service worker) removes ~28 KB of duplicated RSC
 * payload from every exported HTML page.
 *
 * Run: npm run dev / npm run build (prebuild) call this automatically.
 */
import fs from 'node:fs';
import path from 'node:path';
import { tools } from '../src/lib/registry';
import { toSummary } from '../src/lib/types';

const outFile = path.join(process.cwd(), 'public', 'search-index.json');
const index = tools.map(toSummary);
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify(index), 'utf8');
console.log(`search-index.json written: ${index.length} tools, ${(fs.statSync(outFile).size / 1024).toFixed(1)} KB`);
