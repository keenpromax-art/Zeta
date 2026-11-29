import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../public/', import.meta.url));
const blocked = ['.dev.vars', '.env', '.env.local', '.dev.vars.local'];
const found = blocked.filter((name) => existsSync(resolve(root, name)));
if (found.length) {
  console.error('Refusing to deploy: secret file(s) present in the static root: ' + found.join(', '));
  process.exit(1);
}
console.log('Deploy safety check OK');
