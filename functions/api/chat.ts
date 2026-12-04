import { rateLimited } from './rate-limit';

interface Env {
  OPENROUTER_API_KEY?: string;
  NVIDIA_API_KEY?: string;
  GROQ_API_KEY?: string;
}

interface ProviderDef {
  url: string;
  env: keyof Env;
  extraHeaders: Record<string, string>;
}

interface ChatMessage {
  role: string;
  content: unknown;
}

interface ChatRequestBody {
  provider?: string;
  model?: string;
  messages?: ChatMessage[];
  apiKeys?: unknown;
  stream?: boolean;
  temperature?: number;
  max_tokens?: number;
  reasoning?: { effort?: string };
}

const PROVIDERS: Record<string, ProviderDef> = {
  openrouter: {
    url: 'https://openrouter.ai/api/v1/chat/completions',
    env: 'OPENROUTER_API_KEY',
    extraHeaders: { 'X-Title': 'Zeta Vision Chat' },
  },
  nvidia: {
    url: 'https://integrate.api.nvidia.com/v1/chat/completions',
    env: 'NVIDIA_API_KEY',
    extraHeaders: {},
  },
  groq: {
    url: 'https://api.groq.com/openai/v1/chat/completions',
    env: 'GROQ_API_KEY',
    extraHeaders: {},
  },
};

const RETRYABLE = new Set([401, 402, 403, 408, 409, 429, 500, 502, 503, 504]);

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { request, env } = context;

  if (rateLimited(request)) return jsonResponse({ error: { message: 'Too many requests. Try again shortly.' } }, 429);
  let body: ChatRequestBody;
  try {
    const raw = await request.text();
    if (raw.length > 1_000_000) return jsonResponse({ error: { message: 'Request body is too large.' } }, 413);
    body = JSON.parse(raw) as ChatRequestBody;
  } catch {
    return jsonResponse({ error: { message: 'Invalid JSON body.' } }, 400);
  }

  const provider = PROVIDERS[body.provider ?? ''];
  if (!provider) {
    return jsonResponse({ error: { message: `Unknown provider: ${body.provider}` } }, 400);
  }
  if (!body.model || !Array.isArray(body.messages) || body.messages.length === 0) {
    return jsonResponse({ error: { message: 'Body must include model and a non-empty messages array.' } }, 400);
  }

  const clientKeys = Array.isArray(body.apiKeys)
    ? body.apiKeys.filter((k): k is string => typeof k === 'string' && !!k.trim()).slice(0, 5).map((k) => k.trim())
    : [];
  const serverKey = env && env[provider.env] ? String(env[provider.env]).trim() : '';
  const keys = clientKeys.length ? clientKeys : serverKey ? [serverKey] : [];
  if (!keys.length) {
    return jsonResponse({ error: { message: `No API key for ${body.provider}. Add one in Settings, or set ${provider.env} on the server.` } }, 401);
  }

  const stream = body.stream !== false;
  const upstreamBody = JSON.stringify({
    model: body.model,
    messages: body.messages,
    stream,
    temperature: typeof body.temperature === 'number' ? body.temperature : 0.4,
    max_tokens: typeof body.max_tokens === 'number' ? Math.max(256, Math.min(body.max_tokens, 15000)) : 8000,
    ...(body.provider === 'openrouter' && body.reasoning?.effort ? { reasoning: { effort: body.reasoning.effort } } : {}),
  });

  let lastError = 'Unknown provider error.';
  const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
  for (let i = 0; i < keys.length; i += 1) {
    let fatal = false;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      let upstream: Response;
      try {
        upstream = await fetch(provider.url, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            authorization: `Bearer ${keys[i]}`,
            ...provider.extraHeaders,
            'HTTP-Referer': (() => { try { return new URL(request.url).origin; } catch { return 'https://zeta.local'; } })(),
          },
          body: upstreamBody,
          signal: AbortSignal.timeout(90000),
        });
      } catch (err) {
        lastError = `Network error contacting ${body.provider}: ${err instanceof Error ? err.message : String(err)}`;
        if (attempt < 2) { await sleep(300 * (attempt + 1)); continue; }
        break;
      }

      if (upstream.ok) {
        if (stream) {
          return new Response(upstream.body, {
            status: 200,
            headers: {
              'content-type': 'text/event-stream; charset=utf-8',
              'cache-control': 'no-cache',
              'x-zeta-provider': String(body.provider),
            },
          });
        }
        const text = await upstream.text();
        return new Response(text, {
          status: 200,
          headers: { 'content-type': 'application/json; charset=utf-8', 'x-zeta-provider': String(body.provider), 'x-zeta-route': 'json' },
        });
      }

      let detail = '';
      try {
        const errJson = (await upstream.json()) as { error?: { message?: string }; message?: string } | null;
        detail = errJson?.error?.message || errJson?.message || JSON.stringify(errJson);
      } catch {
        detail = await upstream.text().catch(() => '');
      }
      lastError = `${body.provider} (key ${i + 1}/${keys.length}) returned ${upstream.status}: ${String(detail).slice(0, 500)}`;
      if (!RETRYABLE.has(upstream.status)) { fatal = true; break; }
      const retryable = upstream.status === 429 || upstream.status >= 500 || upstream.status === 408 || upstream.status === 409;
      if (!retryable || attempt === 2) break;
      const retryAfter = Number(upstream.headers.get('retry-after'));
      const backoff = Number.isFinite(retryAfter) && retryAfter > 0 ? Math.min(retryAfter * 1000, 4000) : 350 * 2 ** attempt;
      await sleep(backoff);
    }
    if (fatal) break;
  }

  return jsonResponse({ error: { message: lastError } }, 502);
};

export const onRequestGet: PagesFunction<Env> = () => {
  return jsonResponse({ ok: true, providers: Object.keys(PROVIDERS) });
};
