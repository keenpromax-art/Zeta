const WINDOW_MS = 60_000;
const MAX_REQUESTS = 30;
const hits = new Map<string, { count: number; reset: number }>();

export function rateLimited(request: Request, max = MAX_REQUESTS): boolean {
  const ip = request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for') || 'local';
  const t = Date.now();
  const row = hits.get(ip);
  if (!row || t >= row.reset) {
    if (hits.size > 5000) hits.delete(hits.keys().next().value as string);
    hits.set(ip, { count: 1, reset: t + WINDOW_MS });
    return false;
  }
  row.count += 1;
  return row.count > max;
}
