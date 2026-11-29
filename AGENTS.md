# AGENTS.md — Zeta Vision Chat

## Architecture (not obvious from filenames)
- `public/index.html` is the entire frontend: inline CSS + inline JS, no framework or bundler. All UI, engine, and processing changes happen in that one file.
- `functions/api/chat.ts` (LLM relay with per-provider key failover) and `functions/api/finance.ts` (Yahoo Finance relay) are Pages Functions compiled into a Worker by `npm run build:worker`. `_routes.json` sends only `/api/*` to them; everything else is served from `public/`.
- `wrangler.jsonc` defines Worker `zeta-vision-chat` with `dist/worker/index.js` as main and `public/` as the `ASSETS` binding; assets serve first and `/api/*` falls through to the Worker.
- `functions/types.d.ts` is a minimal hand-written Pages type shim; `npm run cf:types` regenerates it.
- `public/peers.json.gz` is generated data, fetched and gunzipped in-browser with `DecompressionStream`. `processing-history.csv` is not referenced by any code.

## Commands
- `npm run dev` — compiles Functions, then serves on `http://127.0.0.1:8788` via `wrangler dev`.
- `npm run build:worker` — compiles `functions/` into `dist/worker/index.js` (gitignored).
- `npm run deploy` — safety check, build, then `wrangler deploy` to Worker `zeta-vision-chat` (`wrangler login` first). Set `OPENROUTER_API_KEY` / `NVIDIA_API_KEY` / `GROQ_API_KEY` as Worker secrets for server-side key fallback.
- Workers Builds (dashboard Git CI) uses Build command `npm run build:worker` and Deploy command `npx wrangler deploy`. There is no GitHub Action.
- `npm run typecheck` — checks two separate projects: root `tsconfig.json` covers `tools/**/*.ts`, `functions/tsconfig.json` covers Pages functions. It does **not** check the inline JS in `public/index.html`.
- `npm run build:peers` — rebuilds `peers.json.gz`. Source XLSX defaults to a hardcoded path outside the repo (`C:\Users\x1-ca\Downloads\ticker_full_dataset_v2.xlsx`); pass the path as `argv[2]` if absent. German regional exchanges and pink sheets are deliberately excluded.
- `npm run build:chartsheet` — regenerates `public/vendor/chartsheet.web.js` (esbuild IIFE of chartsheet with Node-Buffer calls rewritten for browsers). Run after changing `tools/build-chartsheet.mjs` or upgrading chartsheet; the generated file is committed because the frontend has no build step.
- There is no test suite, linter, or formatter. `npm run check:js` only parses the inline `<script>` in `public/index.html`; it is not a behavioral test. `npm run check:queries` executes the workbook-answer helpers against a fixture table and asserts exact answers, ambiguity handling and provenance.

## Verification that actually catches regressions
- After editing inline JS, run `npm run check:js` (extracts the `<script>` body and parses it); `npm run typecheck` alone will miss JS errors.
- The browser-run MCP tool cannot reach the local dev server (proxy returns Cloudflare error 1003). Use local headless Chrome instead: `--headless=new --remote-debugging-port=9222` plus CDP `Runtime.evaluate`, `DOM.setFileInputFiles`, and `Page.captureScreenshot`, or `--screenshot` for static shots. Start `npm run dev` first.
- PDF ingestion can be tested end-to-end by generating a PDF with Chrome `--print-to-pdf` and attaching it to `#fileInput` via CDP.
- There is no test suite; browser smoke tests and `npm run typecheck` are the available safety net.

## Constraints and gotchas
- API keys live in browser localStorage; server-side fallbacks are `OPENROUTER_API_KEY`, `NVIDIA_API_KEY`, `GROQ_API_KEY` via gitignored `.dev.vars`/`.env`. Model calls and CDN libraries (KaTeX, pdf.js, XLSX, Tesseract) require network; the service worker only guarantees cached app shell assets.
- Direct API mode (Settings toggle) sends model calls straight to the provider with the browser-stored key; DCF/comps work without `/api/finance` by using editable starter inputs. `public/sw.js` has a hardcoded cache name (`zeta-vNN`). Bump it whenever `public/index.html` or another shell asset changes, or installed PWAs keep serving the old UI.
- `PRODUCT.md` and `DESIGN.md` are user-pinned canon: every listed feature must survive changes, and the dark ChatGPT-style workspace is intentional. LaTeX and markdown tables were previously broken in production and must keep rendering.
- The Impeccable design workflow is in use: run `impeccable context --target public/index.html` once per session and `impeccable detect --json public/index.html` after UI edits. Design-token advisories are expected; warnings are not.
- Finance/peer trigger parsing in `public/index.html` was validated against ~10,000 generated phrasings; treat it as fragile and re-verify with equivalent coverage before changing it.
- `dev-out.log` and `wrangler.log` are gitignored runtime artifacts, not sources of truth.
