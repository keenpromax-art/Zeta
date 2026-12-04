import { rateLimited } from './rate-limit';

interface Env {
  [key: string]: string | undefined;
}

type StatementKind = 'quote' | 'income' | 'balance' | 'cashflow' | 'financials';

interface FinanceRequestBody {
  ticker?: string;
  symbol?: string;
  q?: string;
  query?: string;
  alts?: unknown;
  statement?: string;
  period?: string;
  year?: string | number;
}

interface TimeseriesPeriodValue {
  fmt: string | null;
  raw: number | null;
}

interface TimeseriesLine {
  name: string;
  rawKey: string;
  values: TimeseriesPeriodValue[];
}

interface TimeseriesData {
  periods: string[];
  lines: TimeseriesLine[];
}

interface StatementData extends TimeseriesData {
  type: StatementKind;
  period: 'annual' | 'quarterly';
}

interface YahooAuth {
  cookie: string;
  crumb: string;
}

interface ResolvedSymbol {
  symbol: string;
  from: string;
}

type Slot = string[];
type StatementTypeMap = Record<StatementKind, Slot[]>;

interface QuoteSummaryRaw {
  price?: Record<string, any>;
  summaryDetail?: Record<string, any>;
  defaultKeyStatistics?: Record<string, any>;
  financialData?: Record<string, any>;
  assetProfile?: Record<string, any>;
}

interface FinanceOut {
  ticker: string;
  resolved: boolean;
  resolvedFrom: string | null;
  year: number | null;
  name: string;
  shortName: string | null;
  exchange: string | null;
  currency: string;
  price: number | null;
  change: number | null;
  changePercent: number | null;
  dayHigh: number | null;
  dayLow: number | null;
  volume: number | null;
  marketCap: number | null;
  pe: number | null;
  forwardPe: number | null;
  eps: number | null;
  dividendYield: number | null;
  beta: number | null;
  fiftyTwoWeekHigh: number | null;
  fiftyTwoWeekLow: number | null;
  revenue: number | null;
  grossProfit: number | null;
  operatingCashflow: number | null;
  freeCashflow: number | null;
  profitMargins: number | null;
  operatingMargins: number | null;
  sector: string | null;
  industry: string | null;
  website: string | null;
  description: string | null;
  statement: StatementData | null;
  statementType: StatementKind;
  period: 'annual' | 'quarterly';
  statements: Record<string, StatementData> | null;
}

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
const YAHOO_TIMEOUT_MS = 12000;

const INCOME_TYPES: Slot[] = [
  ['TotalRevenue'],
  ['CostOfRevenue'],
  ['GrossProfit'],
  ['ResearchDevelopment'],
  ['SellingGeneralAdministrative'],
  ['OperatingExpenses'],
  ['OperatingIncome'],
  ['InterestIncome'],
  ['InterestExpense'],
  ['NonInterestIncome'],
  ['NonInterestExpense'],
  ['TotalOtherIncomeExpenseNet'],
  ['EBIT'],
  ['IncomeBeforeTax'],
  ['IncomeTaxExpense'],
  ['NetIncomeFromContinuingOps'],
  ['NetIncome'],
];

const BALANCE_TYPES: Slot[] = [
  ['TotalAssets'],
  ['CurrentAssets'],
  ['CashAndCashEquivalents', 'CashCashEquivalentsAndShortTermInvestments'],
  ['AccountsReceivable'],
  ['Inventory'],
  ['OtherCurrentAssets'],
  ['AvailableForSaleSecurities', 'HeldToMaturitySecurities'],
  ['NetPPE'],
  ['Goodwill'],
  ['CurrentLiabilities'],
  ['AccountsPayable', 'Payables'],
  ['TotalDeposits'],
  ['ShortTermDebt'],
  ['LongTermDebt'],
  ['TotalDebt'],
  ['TotalLiabilitiesNetMinorityInterest', 'TotalLiab'],
  ['StockholdersEquity', 'TotalStockholderEquity'],
  ['MinorityInterest'],
  ['TotalEquityGrossMinorityInterest'],
  ['RetainedEarnings'],
];

const CASHFLOW_TYPES: Slot[] = [
  ['OperatingCashFlow'],
  ['NetIncome'],
  ['DepreciationAndAmortization'],
  ['ChangeInWorkingCapital'],
  ['CapitalExpenditure'],
  ['FreeCashFlow'],
  ['InvestingCashFlow'],
  ['FinancingCashFlow'],
  ['BeginningCashPosition'],
  ['EndCashPosition'],
  ['ChangesInCash'],
];

const STATEMENT_TYPE_MAP: StatementTypeMap = {
  income: INCOME_TYPES,
  balance: BALANCE_TYPES,
  cashflow: CASHFLOW_TYPES,
  quote: [],
  financials: [],
};

const LINE_LABELS: Record<string, string> = {
  TotalAssets: 'Total assets',
  CurrentAssets: 'Current assets',
  CashAndCashEquivalents: 'Cash & equivalents',
  CashCashEquivalentsAndShortTermInvestments: 'Cash & short-term investments',
  AccountsReceivable: 'Accounts receivable',
  Inventory: 'Inventory',
  OtherCurrentAssets: 'Other current assets',
  AvailableForSaleSecurities: 'Available-for-sale securities',
  HeldToMaturitySecurities: 'Held-to-maturity securities',
  NetPPE: 'Net property, plant & equipment',
  Goodwill: 'Goodwill',
  CurrentLiabilities: 'Current liabilities',
  AccountsPayable: 'Accounts payable',
  Payables: 'Payables',
  TotalDeposits: 'Deposits',
  ShortTermDebt: 'Short-term debt',
  LongTermDebt: 'Long-term debt',
  TotalDebt: 'Total debt',
  TotalLiabilitiesNetMinorityInterest: 'Total liabilities',
  TotalLiab: 'Total liabilities',
  StockholdersEquity: "Shareholders' equity",
  TotalStockholderEquity: "Shareholders' equity",
  MinorityInterest: 'Minority interest',
  TotalEquityGrossMinorityInterest: 'Total equity',
  RetainedEarnings: 'Retained earnings',
  TotalRevenue: 'Revenue',
  CostOfRevenue: 'Cost of revenue',
  GrossProfit: 'Gross profit',
  ResearchDevelopment: 'R&D expense',
  SellingGeneralAdministrative: 'SG&A expense',
  OperatingExpenses: 'Operating expenses',
  OperatingIncome: 'Operating income',
  InterestIncome: 'Interest income',
  InterestExpense: 'Interest expense',
  NonInterestIncome: 'Non-interest income',
  NonInterestExpense: 'Non-interest expense',
  TotalOtherIncomeExpenseNet: 'Other income (expense), net',
  EBIT: 'EBIT',
  IncomeBeforeTax: 'Income before tax',
  IncomeTaxExpense: 'Income tax expense',
  NetIncomeFromContinuingOps: 'Income from continuing ops',
  NetIncome: 'Net income',
  OperatingCashFlow: 'Operating cash flow',
  CapitalExpenditure: 'Capital expenditure',
  FreeCashFlow: 'Free cash flow',
  InvestingCashFlow: 'Investing cash flow',
  FinancingCashFlow: 'Financing cash flow',
  DepreciationAndAmortization: 'Depreciation & amortization',
  ChangeInWorkingCapital: 'Change in working capital',
  BeginningCashPosition: 'Beginning cash',
  EndCashPosition: 'Ending cash',
  ChangesInCash: 'Net change in cash',
};

async function getYahooAuth(): Promise<YahooAuth> {
  const r1 = await fetch('https://fc.yahoo.com', { headers: { 'User-Agent': UA }, redirect: 'manual', signal: AbortSignal.timeout(YAHOO_TIMEOUT_MS) });
  const setCookies = r1.headers.getSetCookie
    ? r1.headers.getSetCookie()
    : [r1.headers.get('set-cookie')].filter((c): c is string => typeof c === 'string' && !!c);
  const cookie = setCookies.map((c) => c.split(';')[0]).join('; ');
  const r2 = await fetch('https://query1.finance.yahoo.com/v1/test/getcrumb', { headers: { 'User-Agent': UA, Cookie: cookie }, signal: AbortSignal.timeout(YAHOO_TIMEOUT_MS) });
  const crumb = (await r2.text()).trim();
  if (!crumb || crumb.length < 4) throw new Error('Could not obtain a Yahoo Finance crumb.');
  return { cookie, crumb };
}

const GOOD_QUOTE_TYPES = new Set(['EQUITY', 'ETF', 'INDEX', 'CRYPTOCURRENCY', 'CURRENCY', 'MUTUALFUND']);

interface YahooSearchQuote {
  symbol?: string;
  quoteType?: string;
  shortname?: string;
  longname?: string;
}

async function searchQuotes(q: string): Promise<YahooSearchQuote[]> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const url = `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(q)}&quotesCount=10&newsCount=0&listsCount=0`;
      const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(YAHOO_TIMEOUT_MS) });
      if (res.ok) {
        const json = (await res.json()) as { quotes?: YahooSearchQuote[] };
        const list = Array.isArray(json.quotes)
          ? json.quotes.filter((x): x is YahooSearchQuote => !!(x && x.symbol && x.quoteType && GOOD_QUOTE_TYPES.has(x.quoteType)))
          : [];
        if (list.length) return list;
      }
    } catch { /* retry below */ }
    if (attempt === 0) await new Promise((r) => setTimeout(r, 400));
  }
  return [];
}

function nameTokenHit(t: string | undefined, nameTokens: string[]): boolean {
  if (!t) return false;
  if (nameTokens.includes(t)) return true;
  if (t.length >= 5 && nameTokens.some((w) => w.startsWith(t) && w.length - t.length <= 3)) return true;
  return false;
}

function nameTokensOf(qt: YahooSearchQuote): string[] {
  return String(qt.longname || qt.shortname || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(/\s+/).filter((t) => t.length > 1);
}

const CO_SUFFIX = new Set(['the', 'of', 'and', 'co', 'company', 'corp', 'corporation', 'inc', 'incorporated', 'ltd', 'limited', 'plc', 'group', 'holdings', 'holding', 'sa', 'nv', 'ag', 'kgaa', 'pty', 'llc', 'llp', 'asa', 'kk', 'kg', 'kkgaa']);

function sameCompany(a: YahooSearchQuote, b: YahooSearchQuote): boolean {
  const A = nameTokensOf(a).filter((t) => !CO_SUFFIX.has(t));
  const B = nameTokensOf(b).filter((t) => !CO_SUFFIX.has(t));
  if (!A.length || !B.length || A.length !== B.length) return false;
  return A.every((t) => B.includes(t));
}

function tokenMatches(t: string, sym: string, symParts: string[], nameTokens: string[]): boolean {
  if (!t) return false;
  if (sym === t || symParts.includes(t)) return true;
  const compact = sym.replace(/[^a-z0-9]/g, '');
  if (compact.length >= 3 && t.length >= 3 && (compact.startsWith(t) || t.startsWith(compact))) return true;
  return nameTokenHit(t, nameTokens);
}

function scoreQuote(query: string, qt: YahooSearchQuote): number {
  const q = String(query || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const qTokens = q.split(/\s+/).filter((t) => t.length > 1);
  if (!qTokens.length) return 0;
  const sym = String(qt.symbol || '').toLowerCase();
  const symParts = sym.split(/[.\-]/).filter(Boolean);
  const nameTokens = String(qt.shortname || qt.longname || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(/\s+/).filter((t) => t.length > 1);
  let hits = 0;
  for (const t of qTokens) if (tokenMatches(t, sym, symParts, nameTokens)) hits += 1;
  return hits / qTokens.length;
}

async function resolveSymbol(candidates: string[]): Promise<ResolvedSymbol | null> {
  for (const raw of candidates) {
    const q = String(raw || '').trim();
    if (!q) continue;
    if (/^[A-Za-z0-9]{1,15}\.[A-Za-z]{1,5}$/.test(q) && !/\.(?:pdf|docx?|xlsx?|csv|txt|png|jpe?g|webp|gif|zip|json|html?|md)$/i.test(q)) {
      return { symbol: q.toUpperCase(), from: q };
    }
    const quotes = await searchQuotes(q);
    const qTokens = q.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/).filter((t) => t.length > 1);
    let fallback: YahooSearchQuote | null = null;
    for (const qt of quotes) {
      if (scoreQuote(q, qt) < 0.5) continue;
      if (!fallback) fallback = qt;
      const nameTokens = nameTokensOf(qt);
      const allNameHit = qTokens.length > 0 && qTokens.every((t) => nameTokenHit(t, nameTokens));
      if (allNameHit && /\.(?:NS|BO)$/.test(qt.symbol || '') && fallback && sameCompany(fallback, qt)) return { symbol: qt.symbol as string, from: q };
    }
    if (fallback) return { symbol: fallback.symbol as string, from: q };
  }
  return null;
}

async function loadQuote(ticker: string, auth: YahooAuth): Promise<QuoteSummaryRaw | null> {
  const modules = ['price', 'summaryDetail', 'defaultKeyStatistics', 'financialData', 'assetProfile'];
  try {
    const url = `https://query1.finance.yahoo.com/v10/finance/quoteSummary/${encodeURIComponent(ticker)}?modules=${modules.join(',')}&crumb=${encodeURIComponent(auth.crumb)}`;
    const res = await fetch(url, { headers: { 'User-Agent': UA, Cookie: auth.cookie }, signal: AbortSignal.timeout(YAHOO_TIMEOUT_MS) });
    const json = (await res.json()) as { quoteSummary?: { result?: QuoteSummaryRaw[] } };
    const r = json?.quoteSummary?.result?.[0];
    if (r && (r.price?.longName || r.price?.shortName || r.assetProfile?.longBusinessSummary)) return r;
  } catch { /* ignore */ }
  return null;
}

function parseYear(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const digits = String(v).replace(/\D/g, '');
  if (!digits) return null;
  let n = parseInt(digits, 10);
  if (n < 100) n += 2000;
  const cur = new Date().getUTCFullYear();
  if (n < 1990 || n > cur + 1) return null;
  return n;
}

function money(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  if (typeof v === 'object') {
    const o = v as { fmt?: string; raw?: unknown };
    return o.fmt ?? (o.raw !== undefined ? String(o.raw) : null);
  }
  return String(v);
}

function toNumber(v: unknown): number | null {
  if (v === null || v === undefined) return null;
  if (typeof v === 'object') {
    const o = v as { raw?: unknown };
    return o.raw !== null && o.raw !== undefined && Number.isFinite(Number(o.raw)) ? Number(o.raw) : null;
  }
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function camelLabel(key: string): string {
  return key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase()).trim();
}

interface YahooTimeseriesRow {
  asOfDate?: string;
  periodType?: string;
  reportedValue?: { raw?: number; fmt?: string };
}

interface YahooTimeseriesResult {
  meta?: { type?: string[] };
  [key: string]: unknown;
}

async function fetchTimeseries(
  ticker: string,
  slots: Slot[],
  period: 'annual' | 'quarterly',
  auth: YahooAuth,
  year: number | null
): Promise<TimeseriesData | null> {
  const prefix = period === 'quarterly' ? 'quarterly' : 'annual';
  const flat = slots.flat();
  const typed = flat.map((t) => prefix + t);
  const nowSec = Math.floor(Date.now() / 1000);
  let p1 = Math.floor(new Date('2018-01-01').getTime() / 1000);
  let p2 = nowSec;
  if (year) {
    p1 = Math.floor(Date.UTC(year - (period === 'quarterly' ? 1 : 3), 0, 1) / 1000);
    p2 = Math.min(Math.floor(Date.UTC(year, 11, 31, 23, 59, 59) / 1000), nowSec);
    if (p2 - p1 < 86400 * 30) p2 = nowSec;
  }
  const url = `https://query1.finance.yahoo.com/ws/fundamentals-timeseries/v1/finance/timeseries/${encodeURIComponent(ticker)}?symbol=${encodeURIComponent(ticker)}&type=${typed.join(',')}&period1=${p1}&period2=${p2}&crumb=${encodeURIComponent(auth.crumb)}`;
  const res = await fetch(url, { headers: { 'User-Agent': UA, Cookie: auth.cookie }, signal: AbortSignal.timeout(YAHOO_TIMEOUT_MS) });
  const json = (await res.json()) as { timeseries?: { result?: YahooTimeseriesResult[] } };
  if (!res.ok) throw new Error('Timeseries request failed: ' + res.status);
  const result = json.timeseries?.result || [];
  const seriesByKey = new Map<string, YahooTimeseriesRow[]>();
  for (const s of result) {
    const typeKey = (s.meta?.type?.[0] || '').replace(/^(annual|quarterly)/, '');
    const arr = s[s.meta?.type?.[0] || ''] as YahooTimeseriesRow[] | undefined;
    if (!Array.isArray(arr) || !arr.length) continue;
    if (!arr.some((x) => x?.reportedValue?.raw !== undefined || x?.reportedValue?.fmt)) continue;
    seriesByKey.set(typeKey, arr);
  }
  if (!seriesByKey.size) return null;

  const periodSet = new Set<string>();
  for (const arr of seriesByKey.values()) for (const r of arr) if (r?.asOfDate) periodSet.add(r.asOfDate);
  const periods = [...periodSet].sort().reverse().slice(0, 6);

  const lines: TimeseriesLine[] = [];
  for (const slot of slots) {
    for (const key of slot) {
      const arr = seriesByKey.get(key);
      if (!arr) continue;
      const byPeriod = new Map(arr.map((r) => [r.asOfDate as string, r]));
      const values: TimeseriesPeriodValue[] = periods.map((p) => {
        const r = byPeriod.get(p);
        return { fmt: money(r?.reportedValue), raw: toNumber(r?.reportedValue) };
      });
      if (values.every((v) => v.raw === null && v.fmt === null)) continue;
      lines.push({ name: LINE_LABELS[key] || camelLabel(key), rawKey: key, values });
      break;
    }
  }
  if (!lines.length) return null;
  return { periods, lines };
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });
}

function rawValue(v: any): number | null {
  return v?.raw ?? null;
}

async function handleFinance(body: FinanceRequestBody, env: Env): Promise<Response> {
  let ticker = String(body.ticker || body.symbol || '').trim().toUpperCase();
  const q = String(body.q || body.query || '').trim();
  const alts = Array.isArray(body.alts)
    ? body.alts.map((x) => String(x || '').trim()).filter(Boolean).slice(0, 4)
    : [];
  const statement = String(body.statement || 'quote').toLowerCase() as StatementKind;
  const period: 'annual' | 'quarterly' = body.period === 'quarterly' ? 'quarterly' : 'annual';
  const year = parseYear(body.year);

  if (!ticker && !q && !alts.length) return jsonResponse({ error: { message: 'ticker or q is required' } }, 400);

  let auth: YahooAuth | null = null;
  for (let attempt = 0; attempt < 2 && !auth; attempt += 1) {
    try { auth = await getYahooAuth(); }
    catch (err) {
      if (attempt === 1) return jsonResponse({ error: { message: String(err instanceof Error ? err.message : err) } }, 502);
    }
  }
  const yahooAuth = auth as YahooAuth;

  let result = ticker ? await loadQuote(ticker, yahooAuth) : null;
  let resolvedFrom: string | null = null;
  if (!result) {
    const candidates: string[] = [];
    for (const c of [q, ticker, ...alts]) if (c && !candidates.some((x) => x.toLowerCase() === c.toLowerCase())) candidates.push(c);
    const found = await resolveSymbol(candidates);
    if (found) {
      result = await loadQuote(found.symbol, yahooAuth);
      if (result) { ticker = found.symbol; resolvedFrom = found.from; }
    }
  }
  if (!result) {
    const label = q || ticker || alts[0] || '';
    return jsonResponse({ resolved: false, query: label, error: { message: `No company found for "${label}"` } }, 200);
  }

  const price = result.price || {};
  const summary = result.summaryDetail || {};
  const stats = result.defaultKeyStatistics || {};
  const financial = result.financialData || {};
  const profile = result.assetProfile || {};

  const out: FinanceOut = {
    ticker,
    resolved: true,
    resolvedFrom,
    year,
    name: price.longName || price.shortName || profile.longName || ticker,
    shortName: price.shortName || null,
    exchange: price.exchangeName || price.exchange || null,
    currency: price.currency || financial.financialCurrency || 'USD',
    price: rawValue(price.regularMarketPrice),
    change: rawValue(price.regularMarketChange),
    changePercent: rawValue(price.regularMarketChangePercent),
    dayHigh: rawValue(price.regularMarketDayHigh),
    dayLow: rawValue(price.regularMarketDayLow),
    volume: rawValue(price.regularMarketVolume),
    marketCap: rawValue(price.marketCap) ?? rawValue(summary.marketCap),
    pe: rawValue(summary.trailingPE) ?? rawValue(stats.trailingPE),
    forwardPe: rawValue(summary.forwardPE) ?? rawValue(stats.forwardPE),
    eps: rawValue(stats.trailingEps),
    dividendYield: rawValue(summary.dividendYield),
    beta: rawValue(stats.beta),
    fiftyTwoWeekHigh: rawValue(summary.fiftyTwoWeekHigh),
    fiftyTwoWeekLow: rawValue(summary.fiftyTwoWeekLow),
    revenue: rawValue(financial.totalRevenue),
    grossProfit: rawValue(financial.grossProfits),
    operatingCashflow: rawValue(financial.operatingCashflow),
    freeCashflow: rawValue(financial.freeCashflow),
    profitMargins: rawValue(financial.profitMargins),
    operatingMargins: rawValue(financial.operatingMargins),
    sector: profile.sector || null,
    industry: profile.industry || null,
    website: profile.website || null,
    description: profile.longBusinessSummary ? String(profile.longBusinessSummary).slice(0, 1200) : null,
    statement: null,
    statementType: statement,
    period,
    statements: null,
  };

  if (statement === 'financials') {
    const statements: Record<string, StatementData> = {};
    for (const type of ['income', 'balance', 'cashflow'] as const) {
      try {
        const data = await fetchTimeseries(ticker, STATEMENT_TYPE_MAP[type], period, yahooAuth, year);
        if (data) statements[type] = { type, period, ...data };
      } catch { /* skip */ }
    }
    out.statements = Object.keys(statements).length ? statements : null;
  } else if (statement === 'income' || statement === 'balance' || statement === 'cashflow') {
    try {
      const data = await fetchTimeseries(ticker, STATEMENT_TYPE_MAP[statement], period, yahooAuth, year);
      if (data) out.statement = { type: statement, period, ...data };
    } catch { /* skip */ }
  }

  return jsonResponse(out);
}

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { request } = context;
  if (rateLimited(request)) return jsonResponse({ error: { message: 'Too many requests. Try again shortly.' } }, 429);
  let body: FinanceRequestBody;
  try {
    const raw = await request.text();
    if (raw.length > 64_000) return jsonResponse({ error: { message: 'Request body is too large.' } }, 413);
    body = JSON.parse(raw) as FinanceRequestBody;
  } catch { body = {}; }
  return handleFinance(body, context.env);
};

export const onRequestGet: PagesFunction<Env> = async (context) => {
  if (rateLimited(context.request, 60)) return jsonResponse({ error: { message: 'Too many requests. Try again shortly.' } }, 429);
  const url = new URL(context.request.url);
  const ticker = (url.searchParams.get('ticker') || '').trim().toUpperCase();
  const q = (url.searchParams.get('q') || '').trim();
  if (!ticker && !q) return jsonResponse({ error: { message: 'ticker or q query param is required' } }, 400);
  const fakeBody: FinanceRequestBody = {
    ticker,
    q,
    statement: url.searchParams.get('statement') || 'quote',
    period: url.searchParams.get('period') || 'annual',
    year: url.searchParams.get('year') || undefined,
  };
  return handleFinance(fakeBody, context.env);
};
