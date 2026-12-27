/**
 * Mint a Toolbox Pro licence key after a one-time purchase (Phase 4).
 *
 *   npm run pro:mint -- --email buyer@example.com [--name "Buyer Name"] [--out key.txt]
 *
 * Reads PRO_LICENSE_PRIVATE_KEY from the environment, falling back to `.env.pro.local`
 * (created by `npm run pro:keygen`). The resulting TBX1.… key is pasted by the buyer
 * on /pro/ and verified offline in the browser with NEXT_PUBLIC_PRO_PUBLIC_KEY.
 */
import fs from 'node:fs';
import path from 'node:path';
import { signProKey, verifyProKey } from '../src/lib/pro';

function readEnvFile(file: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!fs.existsSync(file)) return out;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (match) out[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
  }
  return out;
}

function arg(args: string[], name: string): string | undefined {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const email = arg(args, '--email') ?? arg(args, '--sub') ?? '';
  const name = arg(args, '--name');
  const out = arg(args, '--out');
  if (!email.trim()) {
    console.error('Usage: npm run pro:mint -- --email buyer@example.com [--name "Buyer Name"] [--out key.txt]');
    process.exit(1);
  }

  const fileEnv = readEnvFile(path.resolve(process.cwd(), '.env.pro.local'));
  const privateKey = (process.env.PRO_LICENSE_PRIVATE_KEY || fileEnv.PRO_LICENSE_PRIVATE_KEY || '').trim();
  const publicKey = (process.env.NEXT_PUBLIC_PRO_PUBLIC_KEY || fileEnv.NEXT_PUBLIC_PRO_PUBLIC_KEY || '').trim();
  if (!privateKey) {
    console.error('✖ PRO_LICENSE_PRIVATE_KEY is not set. Run `npm run pro:keygen` first or export the key.');
    process.exit(1);
  }

  const iat = Math.floor(Date.now() / 1000);
  const key = await signProKey({ sub: email.trim(), name: name?.trim() || undefined, iat }, privateKey);

  if (publicKey) {
    const check = await verifyProKey(key, publicKey);
    if (!check.ok) {
      console.error(`✖ Minted key failed self-verification (${check.error}) — does the public key match the private key?`);
      process.exit(1);
    }
  }

  console.log('Toolbox Pro licence key (send to the buyer):\n');
  console.log(key);
  console.log(`\nBuyer: ${email.trim()}${name ? ` (${name.trim()})` : ''} · issued ${new Date(iat * 1000).toISOString()}`);
  if (out) {
    fs.writeFileSync(path.resolve(process.cwd(), out), `${key}\n`, 'utf8');
    console.log(`Saved to ${out}`);
  }
}

main().catch((error) => {
  console.error('✖ pro:mint failed:', error instanceof Error ? error.message : error);
  process.exit(1);
});
