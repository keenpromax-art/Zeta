import { build } from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const outDir = fileURLToPath(new URL('../public/vendor/', import.meta.url));
mkdirSync(outDir, { recursive: true });

await build({
  entryPoints: [fileURLToPath(new URL('../node_modules/chartsheet/src/index.js', import.meta.url))],
  bundle: true,
  minify: true,
  format: 'iife',
  globalName: 'ChartsheetWeb',
  platform: 'browser',
  target: 'es2019',
  outfile: fileURLToPath(new URL('../public/vendor/chartsheet.web.js', import.meta.url)),
});

const outFile = fileURLToPath(new URL('../public/vendor/chartsheet.web.js', import.meta.url));
// chartsheet asks for a Node Buffer; browsers have none, so work in Uint8Array throughout.
const patched = readFileSync(outFile, 'utf8')
  .replaceAll('generateAsync({type:"nodebuffer",compression:"DEFLATE"})', 'generateAsync({type:"uint8array",compression:"DEFLATE"})')
  .replaceAll('Buffer.isBuffer(t)?t:Buffer.from(t)', '(t instanceof Uint8Array||t instanceof ArrayBuffer)?t:new Uint8Array(t)')
  .replace('if(Buffer.isBuffer(t))return t;if(t instanceof Uint8Array||t instanceof ArrayBuffer)return Buffer.from(t);', 'if(t instanceof Uint8Array||t instanceof ArrayBuffer)return t;');
if (patched.includes('generateAsync({type:"nodebuffer"')) throw new Error('chartsheet bundle still asks Buffer for output');
writeFileSync(outFile, patched);
