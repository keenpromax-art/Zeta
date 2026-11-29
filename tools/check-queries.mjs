import { readFileSync } from 'node:fs';
import { Script, createContext } from 'node:vm';
import { createRequire } from 'node:module';
const XLSX = createRequire(import.meta.url)('xlsx');

const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const match = html.match(/<script>\s*'use strict';([\s\S]*?)<\/script>/);
if (!match) { console.error('Inline script block not found'); process.exit(1); }
const js = match[1];
const start = js.indexOf('const numOrNull =');
const end = js.indexOf('function runPdfQuery');
if (start < 0 || end < 0) { console.error('Query helpers not found in inline JS'); process.exit(1); }
const xlsxColMatch = js.match(/function xlsxCol\(idx\) \{[\s\S]*?\n\}/);
if (!xlsxColMatch) { console.error('xlsxCol not found'); process.exit(1); }
const ctx = createContext({ console, XLSX });
new Script(xlsxColMatch[0] + '\n' + js.slice(start, end) + '\nthis.__q = { exactWorkbookQuery, answerWorkbookQuery, scoreRegions, numericStats, detectSheetRegions };', { filename: 'index.html <query helpers>' }).runInContext(ctx);
const { exactWorkbookQuery, answerWorkbookQuery, detectSheetRegions } = ctx.__q;

const rows = [
  { Region: 'North', Product: 'A', Revenue: 100, Units: 10, Date: '2024-01-01' },
  { Region: 'North', Product: 'B', Revenue: 200, Units: 20, Date: '2024-02-01' },
  { Region: 'South', Product: 'A', Revenue: 150, Units: 15, Date: '2024-03-01' },
  { Region: 'South', Product: 'B', Revenue: 300, Units: 30, Date: '2025-01-01' },
  { Region: 'South', Product: 'C', Revenue: null, Units: null, Date: '2025-02-01' },
];
const profile = {
  colInfo: [{ name: 'Revenue', missing: 1, missingPct: 20 }, { name: 'Units', missing: 1, missingPct: 20 }],
  numericColumns: ['Revenue', 'Units'], dateColumns: ['Date'],
  duplicates: 0, duplicatePct: '0%', correlations: [{ a: 'Revenue', b: 'Units', r: 1 }],
};
const set = { name: 'Sales', sheet: 'Sheet1', ref: 'A1:E6', rows, profile, kind: 'sheet' };

const cases = [
  ['average revenue', /average of Revenue: 187\.5 \(n = 4, 1 blank excluded\)/],
  ['what was total revenue in 2024', /total of Revenue \(after 1 filter\): 450 \(n = 3\)/],
  ['total revenue by region', /South \| 450 \| 2/],
  ['top 2 by revenue', /top 2 by Revenue[\s\S]*\| 300 \|/],
  ['rows where revenue > 150 and units > 15', /2 row\(s\) matched/],
  ['correlation between revenue and units', /Pearson r between Revenue and Units[\s\S]*1/],
  ['90th percentile of revenue', /90th percentile of Revenue[\s\S]*270/],
  ['average profit', /column/i],
  ['describe revenue', /Statistics for Revenue[\s\S]*\| IQR outliers \| 0 \|/],
  ['how many rows', /5 rows/],
];
let failures = 0;
for (const [question, expected] of cases) {
  const got = exactWorkbookQuery(question, rows, profile) || '(no answer)';
  if (!expected.test(got)) { failures += 1; console.error('FAIL', question, '=>', got.replace(/\n/g, ' | ')); }
}
const prov = answerWorkbookQuery('average revenue', [set]) || '';
if (!/\[Table: Sales \(A1:E6\) \| columns:/.test(prov)) { failures += 1; console.error('FAIL provenance =>', prov.replace(/\n/g, ' | ')); }
const costRows = [{ Region: 'North', Cost: 40 }, { Region: 'South', Cost: 90 }];
const costSet = {
  name: 'Costs', sheet: 'Sheet1', ref: 'E2:F4', rows: costRows, kind: 'sheet',
  profile: { colInfo: [], numericColumns: ['Cost'], dateColumns: [], duplicates: 0, duplicatePct: '0%', correlations: [] },
};
const compare = answerWorkbookQuery('compare total revenue in Sales and total cost in Costs', [set, costSet]) || '';
if (!/\*\*Sales \(A1:E6\):\*\*/.test(compare) || !/\*\*Costs \(E2:F4\):\*\*/.test(compare) || !/total of Cost: 130/.test(compare)) {
  failures += 1; console.error('FAIL named comparison =>', compare.replace(/\n/g, ' | '));
}
const ambiguousSet = { ...set, name: 'Other sales' };
const amb = answerWorkbookQuery('average revenue', [set, ambiguousSet]) || '';
if (!/Which table did you mean\?/.test(amb)) { failures += 1; console.error('FAIL ambiguity =>', amb.replace(/\n/g, ' | ')); }

const ws = XLSX.utils.aoa_to_sheet([
  ['Sales', null, null, 'Costs', null],
  ['Region', 'Product', 'Revenue', 'Region', 'Cost'],
  ['North', 'A', 100, 'North', 40],
  ['South', 'B', 300, 'South', 90],
]);
const regions = detectSheetRegions('Data', ws);
if (regions.length !== 2) { failures += 1; console.error('FAIL region split =>', regions.map((r) => r.name + ':' + r.ref).join(' | ')); }
else {
  if (!regions.some((r) => r.name === 'Sales' && r.columns.join(',') === 'Region,Product,Revenue')) { failures += 1; console.error('FAIL Sales region', regions.map((r) => r.columns).join(' | ')); }
  if (!regions.some((r) => r.name === 'Costs' && r.columns.join(',') === 'Region,Cost')) { failures += 1; console.error('FAIL Costs region', regions.map((r) => r.columns).join(' | ')); }
}

if (failures) { console.error(failures + ' query regression(s) failed'); process.exit(1); }
console.log('Workbook query regressions OK (' + (cases.length + 4) + ' checks)');
