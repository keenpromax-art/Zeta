import { readFileSync } from 'node:fs';
import { Script, createContext } from 'node:vm';

const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const match = html.match(/<script>\s*'use strict';([\s\S]*?)<\/script>/);
if (!match) { console.error('Inline script block not found'); process.exit(1); }
const js = match[1];

// Extract finance/peer trigger parsing functions from inline JS.
// These are the functions used by the finance/peer trigger heuristics described in DESIGN.md/PRODUCT.md.
const start = js.indexOf('const FIN_STOP = new Set([');
const end = js.indexOf('\nfunction clipText(', start);
if (start < 0 || end < 0) { console.error('Trigger parser block not found'); process.exit(1); }
const ctx = createContext({ console });
new Script(js.slice(start, end) + '\nthis.__t = { financeEntities, parseFinanceCommand, parsePeerCommand, parseModelCommand };', { filename: 'index.html <trigger fns>' }).runInContext(ctx);

const {
  financeEntities,
  parseFinanceCommand,
  parsePeerCommand,
  parseModelCommand,
} = ctx.__t || {};

// ---- Test cases: finance intent detection (should be true) ----
const financeTrue = [
  'pull up infy.ns CFS',
  'pull up aapl financials',
  'smfg balance sheet for 2024',
  'what is the cash flow of tcs',
  'infosys financials',
  'apple stock price',
  'how much is tsla worth',
  'pull up infy.ns CFS',
  'quarterly INOXWIND.NS',
  'all 3 statements of reliance',
  'balance-sheet of tcs',
  'cash-flow statement of hdfc bank',
  'statement of financial position jpmorgan chase',
  'fundamentals of reliance',
  'quarterly results of tcs',
  'net assets of infosys',
  'reliance vs bpcl income statement',
  'compare tcs and infosys financials',
  'profit of reliance',
  'sales of tcs',
  'quaterly revenue of reliance',
];

// ---- Test cases: non-finance (should be false) ----
const financeFalse = [
  'what does EBIT mean',
  'pull request',
  'read this page and give me the key points',
  'extract every key number from this image',
  'hello how are you',
  'the weather is nice',
  'what is a stock',
  'WHERE IS AAPL',
  'define revenue',
  'is this image clear',
  'explain this diagram',
];

// ---- Test cases: peer intent detection (should be true) ----
const peerTrue = [
  'peer analysis of reliance',
  'competitors of infosys',
  'similar companies to tcs',
  'benchmark against peers of reliance',
  'peer analysis of reliance and tcs',
  'compare peers of tcs with infosys',
  'who are the competitors of apple',
];

// ---- Test cases: non-peer (should be false) ----
const peerFalse = [
  'peer review of this code',
  'peer to peer network',
  'pull up infy.ns CFS',
  'infosys financials',
  'what does EBIT mean',
];

let failures = 0;

function check(label, actual, expected) {
  const ok = actual === expected;
  if (!ok) {
    failures += 1;
    console.error(`FAIL ${label}: expected ${expected}, got ${actual}`);
  }
  return ok;
}

if (typeof parseFinanceCommand === 'function') {
  for (const q of financeTrue) { check(`finance:true "${q}"`, Boolean(parseFinanceCommand(q)), true); }
  for (const q of financeFalse) { check(`finance:false "${q}"`, Boolean(parseFinanceCommand(q)), false); }
} else {
  console.warn('parseFinanceCommand not found in inline JS; skipping finance intent checks');
}

if (typeof parsePeerCommand === 'function') {
  for (const q of peerTrue) { check(`peer:true "${q}"`, Boolean(parsePeerCommand(q)), true); }
  for (const q of peerFalse) { check(`peer:false "${q}"`, Boolean(parsePeerCommand(q)), false); }
} else {
  console.warn('parsePeerCommand not found in inline JS; skipping peer intent checks');
}

if (typeof parseFinanceCommand === 'function') {
  const r = parseFinanceCommand('pull up infy.ns CFS');
  check('parseFinanceCommand returns object', typeof r === 'object' && r !== null, true);
  if (r && typeof r === 'object') {
    check('parseFinanceCommand ticker', r.ticker === 'INFY.NS' || r.symbol === 'INFY.NS', true);
  }
} else {
  console.warn('parseFinanceCommand not found in inline JS; skipping');
}

if (typeof parsePeerCommand === 'function') {
  const r = parsePeerCommand('peer analysis of reliance');
  check('parsePeerCommand returns object', typeof r === 'object' && r !== null, true);
} else {
  console.warn('parsePeerCommand not found in inline JS; skipping');
}

if (typeof parseModelCommand === 'function') {
  const r = parseModelCommand('dcf of infosys');
  check('parseModelCommand returns object', typeof r === 'object' && r !== null, true);
  if (r && typeof r === 'object') {
    check('parseModelCommand kind', r.kind === 'dcf', true);
    check('parseModelCommand company', r.q === 'infosys' || r.ticker === 'INFOSYS', true);
  }
} else {
  console.warn('parseModelCommand not found in inline JS; skipping');
}

if (typeof financeEntities === 'function') {
  const r = financeEntities('reliance vs bpcl income statement');
  check('financeEntities returns object', typeof r === 'object' && r !== null, true);
  if (r && typeof r === 'object') {
    check('financeEntities has candidates', Array.isArray(r.cands) && r.cands.length > 0, true);
  }
} else {
  console.warn('financeEntities not found in inline JS; skipping');
}

if (typeof parseModelCommand === 'function') {
  for (const [word, expected] of [['two', 2], ['three', 3], ['four', 4], ['five', 5], ['six', 6]]) {
    const r = parseModelCommand(`build a ${word} year dcf for apple`);
    check(`model years "${word}"`, r && r.years === expected, true);
  }
}

if (typeof parseFinanceCommand === 'function') {
  const companies = ['reliance', 'infosys', 'apple', 'tcs', 'hdfc bank', 'jpmorgan chase', 'infy.ns', 'aapl'];
  const phrases = ['financials', 'balance sheet', 'cash flow', 'income statement', 'quarterly results', 'stock price'];
  const templates = [
    (c, p) => `${p} of ${c}`,
    (c, p) => `${c} ${p}`,
    (c, p) => `pull up ${c} ${p}`,
  ];
  let generated = 0;
  for (const c of companies) for (const p of phrases) for (const t of templates) {
    const q = t(c, p);
    generated += 1;
    check(`generated:${q}`, Boolean(parseFinanceCommand(q)), true);
  }
  console.log(`Generated phrase matrix: ${generated} cases`);
}

if (failures) {
  console.error(failures + ' trigger regression(s) failed');
  process.exit(1);
}
console.log('Trigger regressions OK');
