import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Script } from 'node:vm';

const target = process.argv[2] ? resolve(process.argv[2]) : new URL('../public/index.html', import.meta.url);
const html = readFileSync(target, 'utf8');
const match = html.match(/<script>\s*'use strict';([\s\S]*?)<\/script>/);
if (!match) {
  console.error('Inline script block not found in index.html');
  process.exit(1);
}
new Script(match[1], { filename: 'index.html <inline>' });
console.log('Inline JS syntax OK');
