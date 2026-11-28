/**
 * Cloudflare Pages runtime types (minimal).
 * Prefer regenerating with: npx wrangler types --path='./functions/types.d.ts'
 */

interface Env {
  [key: string]: string | undefined;
}

interface PagesFunctionEventContext<EnvType = Env> {
  request: Request;
  env: EnvType;
  params: Record<string, string>;
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

type PagesFunction<EnvType = Env> = (
  context: PagesFunctionEventContext<EnvType>
) => Response | Promise<Response>;
