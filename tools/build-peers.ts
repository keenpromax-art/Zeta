/**
 * Build peers.json.gz (compact peer index) from ticker_full_dataset_v2.xlsx.
 *
 * Usage: npx tsx tools/build-peers.ts [path/to/ticker_full_dataset_v2.xlsx]
 * Output: peers.json.gz  (gzip JSON, keyed by ticker)
 */
import { gzipSync } from 'node:zlib';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { read as readXlsx, utils as xlsxUtils } from 'xlsx';

const SRC = process.argv[2] || String.raw`C:\Users\x1-ca\Downloads\ticker_full_dataset_v2.xlsx`;
const OUT = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'peers.json.gz');

/** Regional German exchanges + pink sheets: not Yahoo-compatible ticker formats,
 *  duplicate the primary listing, and are illiquid. */
const EXCLUDE_EXCHANGES = new Set(['FRA', 'DUS', 'STU', 'MUN', 'HAN', 'HAM', 'PNK']);

function clip(s: unknown, n: number): string | null {
  if (s === null || s === undefined || s === '') return null;
  const str = String(s).trim();
  if (!str) return null;
  return str.length <= n ? str : str.slice(0, n - 1) + '…';
}

function num(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const f = Number(v);
  if (!Number.isFinite(f)) return null;
  return Number.isInteger(f) ? f : Math.round(f * 100) / 100;
}

type Row = (string | number | boolean | null | undefined)[];

type PeerEntry = [string, number | null, string | null, (string | null)?];
type BmEntry = [string, string | null, (string | null)?];

interface PeerRecord {
  n: string | null;
  c: string | null;
  s: string | null;
  si: string | null;
  mc: number | null;
  e: string | null;
  p?: PeerEntry[];
  b?: BmEntry[];
  bb?: string;
  biz?: string[];
  risk?: string[];
}

function main(): void {
  const t0 = Date.now();
  const wb = readXlsx(readFileSync(SRC), { type: 'buffer', dense: true, cellDates: false });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows = xlsxUtils.sheet_to_json<Row>(ws, { header: 1, blankrows: false, defval: null });
  if (!rows.length) throw new Error('Workbook has no rows');

  const hdr = rows[0].map((h) => String(h ?? ''));
  const idx = new Map<string, number>();
  hdr.forEach((h, i) => idx.set(h, i));

  const col = (r: Row, k: string): unknown => {
    const i = idx.get(k);
    return i === undefined ? null : r[i];
  };

  const kept: Row[] = [];
  const exchCount = new Map<string, number>();
  const excludedSamples = new Map<string, string[]>();
  for (let i = 1; i < rows.length; i += 1) {
    const r = rows[i];
    const e = String(col(r, 'Exchange') ?? '');
    exchCount.set(e, (exchCount.get(e) || 0) + 1);
    if (EXCLUDE_EXCHANGES.has(e)) {
      if (!excludedSamples.has(e)) excludedSamples.set(e, []);
      const list = excludedSamples.get(e)!;
      if (list.length < 3) list.push(String(col(r, 'Ticker') ?? ''));
      continue;
    }
    if (!col(r, 'Ticker')) continue;
    kept.push(r);
  }

  let excludedTotal = 0;
  for (const e of EXCLUDE_EXCHANGES) excludedTotal += exchCount.get(e) || 0;
  console.log(`kept rows: ${kept.length} (excluded ${excludedTotal} on ${[...EXCLUDE_EXCHANGES].sort().join(',')})`);
  console.log('excluded ticker samples:', Object.fromEntries([...excludedSamples.entries()].map(([k, v]) => [k, v.slice(0, 3)])));

  const tickers = new Set(kept.map((r) => String(col(r, 'Ticker'))));
  console.log(`distinct tickers: ${tickers.size}  read ${((Date.now() - t0) / 1000).toFixed(0)}s`);

  const out: Record<string, PeerRecord> = Object.create(null);
  for (const r of kept) {
    const t = String(col(r, 'Ticker'));
    if (Object.hasOwn(out, t)) continue;

    const rec: PeerRecord = {
      n: clip(col(r, 'Company'), 80),
      c: clip(col(r, 'Country'), 40),
      s: clip(col(r, 'Sector'), 40),
      si: clip(col(r, 'Sub_Industry'), 60),
      mc: num(col(r, 'Market_Cap')),
      e: clip(col(r, 'Exchange'), 8),
    };

    const p: PeerEntry[] = [];
    for (const i of [1, 2, 3] as const) {
      const ptRaw = col(r, `Peer${i}`);
      if (!ptRaw) continue;
      const pt = String(ptRaw);
      const entry = [pt, num(col(r, `Peer${i}_MarketCap`)), clip(col(r, `Peer${i}_Match`), 24)] as PeerEntry;
      if (!tickers.has(pt)) entry.push(clip(col(r, `Peer${i}_Name`), 70) ?? undefined);
      p.push(entry);
    }
    if (p.length) rec.p = p;

    const b: BmEntry[] = [];
    for (const i of [1, 2, 3] as const) {
      const btRaw = col(r, `BM_Peer${i}`);
      if (!btRaw) continue;
      const bt = String(btRaw);
      const entry = [bt, clip(col(r, `BM_Peer${i}_Country`), 30)] as BmEntry;
      if (!tickers.has(bt)) entry.push(clip(col(r, `BM_Peer${i}_Name`), 70) ?? undefined);
      b.push(entry);
    }
    if (b.length) rec.b = b;

    const bb = clip(col(r, 'BM_Peer_Basis'), 60);
    if (bb) rec.bb = bb;

    const biz: string[] = [];
    for (let i = 1; i <= 6; i += 1) {
      const x = clip(col(r, `Main_Business_${i}`), 60);
      if (x) biz.push(x);
    }
    if (biz.length) rec.biz = biz.slice(0, 5);

    const risk: string[] = [];
    for (let i = 1; i <= 6; i += 1) {
      const x = clip(col(r, `Business_Risk_${i}`), 130);
      if (x) risk.push(x);
    }
    if (risk.length) rec.risk = risk.slice(0, 5);

    out[t] = rec;
  }

  const raw = Buffer.from(JSON.stringify(out), 'utf-8');
  const gz = gzipSync(raw, { level: 9 });
  writeFileSync(OUT, gz);
  console.log(
    `records: ${Object.keys(out).length}  raw: ${(raw.length / 1e6).toFixed(1)} MB  gz: ${(gz.length / 1e6).toFixed(1)} MB  total ${((Date.now() - t0) / 1000).toFixed(0)}s -> ${OUT}`
  );
}

// Allow import without running (for tests).
const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) main();
