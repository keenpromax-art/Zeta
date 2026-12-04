import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const built = fileURLToPath(new URL('../dist/worker/index.js', import.meta.url));
const blocked = ['.dev.vars', '.env', '.env.local', '.dev.vars.local'];
const found = blocked.filter((name) => existsSync(root + name));
if (existsSync(built) && /(?:sk-|github_pat_|AIza)[A-Za-z0-9_-]{16,}/.test(readFileSync(built, 'utf8'))) found.push('dist/worker/index.js (embedded key)');
if (found.length) {
  console.error('Refusing to deploy: secret file(s) present: ' + found.join(', '));
  process.exit(1);
}
console.log('Deploy safety check OK');
