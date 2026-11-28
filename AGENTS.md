# AGENTS.md — Zeta Vision Chat

## Architecture (not obvious from filenames)
- `index.html` is the entire frontend: inline CSS + inline JS, no framework, bundler, or build step. All UI, engine, and processing changes happen in that one file.
- `functions/api/chat.ts` (LLM relay with per-provider key failover) and `functions/api/finance.ts` (Yahoo Finance relay) are Cloudflare Pages Functions. `_routes.json` sends only `/api/*` to them; everything else is static.
- `functions/types.d.ts` is a minimal hand-written Pages type shim; `npm run cf:types` regenerates it.
- `peers.json.gz` is generated data, fetched and gunzipped in-browser with `DecompressionStream`. `processing-history.csv` is not referenced by any code.

## Commands
- `npm run dev` — serves on `http://127.0.0.1:8788` via `wrangler pages dev .`; `wrangler.toml` sets the Pages output directory and compatibility date.
- `npm run deploy` — uploads the static root to a Cloudflare Pages project named `zeta-vision-chat` (`wrangler login` first). No build step; `.cfignore` keeps dev files out. Set `OPENROUTER_API_KEY` / `NVIDIA_API_KEY` / `GROQ_API_KEY` as Pages secrets for server-side key fallback.
- `wrangler.toml` declares `pages_build_output_dir = "."` so the repo is recognised as Pages, not a Worker. `.github/workflows/deploy.yml` deploys to Cloudflare Pages on every push to `main`; it needs repo secrets `CLOUDFLARE_API_TOKEN` (Pages:Edit) and `CLOUDFLARE_ACCOUNT_ID`. Disable the Cloudflare dashboard Git build for the same project so only the Action deploys.
- `npm run typecheck` — checks two separate projects: root `tsconfig.json` covers `tools/**/*.ts`, `functions/tsconfig.json` covers Pages functions. It does **not** check the inline JS in `index.html`.
- `npm run build:peers` — rebuilds `peers.json.gz`. Source XLSX defaults to a hardcoded path outside the repo (`C:\Users\x1-ca\Downloads\ticker_full_dataset_v2.xlsx`); pass the path as `argv[2]` if absent. German regional exchanges and pink sheets are deliberately excluded.
- `npm run build:chartsheet` — regenerates `vendor/chartsheet.web.js` (esbuild IIFE of chartsheet with Node-Buffer calls rewritten for browsers). Run after changing `tools/build-chartsheet.mjs` or upgrading chartsheet; the generated file is committed because the app has no build step.
- There is no test suite, linter, or formatter. `npm run check:js` only parses the inline `<script>` in `index.html`; it is not a behavioral test.

## Verification that actually catches regressions
- After editing inline JS, run `npm run check:js` (extracts the `<script>` body and parses it); `npm run typecheck` alone will miss JS errors.
- The browser-run MCP tool cannot reach the local dev server (proxy returns Cloudflare error 1003). Use local headless Chrome instead: `--headless=new --remote-debugging-port=9222` plus CDP `Runtime.evaluate`, `DOM.setFileInputFiles`, and `Page.captureScreenshot`, or `--screenshot` for static shots. Start `npm run dev` first.
- PDF ingestion can be tested end-to-end by generating a PDF with Chrome `--print-to-pdf` and attaching it to `#fileInput` via CDP.
- There is no test suite; browser smoke tests and `npm run typecheck` are the available safety net.

## Constraints and gotchas
- API keys live in browser localStorage; server-side fallbacks are `OPENROUTER_API_KEY`, `NVIDIA_API_KEY`, `GROQ_API_KEY` via gitignored `.dev.vars`/`.env`. Model calls and CDN libraries (KaTeX, pdf.js, XLSX, Tesseract) require network; the service worker only guarantees cached app shell assets.
- Direct API mode (Settings toggle) sends model calls straight to the provider with the browser-stored key; DCF/comps work without `/api/finance` by using editable starter inputs. `sw.js` has a hardcoded cache name (`zeta-vNN`). Bump it whenever `index.html` or another shell asset changes, or installed PWAs keep serving the old UI.
- `PRODUCT.md` and `DESIGN.md` are user-pinned canon: every listed feature must survive changes, and the dark ChatGPT-style workspace is intentional. LaTeX and markdown tables were previously broken in production and must keep rendering.
- The Impeccable design workflow is in use: run `impeccable context --target index.html` once per session and `impeccable detect --json index.html` after UI edits. Design-token advisories are expected; warnings are not.
- Finance/peer trigger parsing in `index.html` was validated against ~10,000 generated phrasings; treat it as fragile and re-verify with equivalent coverage before changing it.
- `dev-out.log` and `wrangler.log` are gitignored runtime artifacts, not sources of truth.
