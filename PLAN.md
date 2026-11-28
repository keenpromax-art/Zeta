# Zeta improvement loop plan

Each iteration: pick the first unchecked item, implement it, verify it, mark it `[x]`, append notes to STATUS.md, then emit the loop control signal.

- [x] Add a repeatable inline-JS syntax check (`npm run check:js`) and update AGENTS.md verification notes.
- [x] Persist the Think toggle across sessions in settings and verify with a browser check.
- [x] Support nested markdown lists in `renderMarkdown` without regressing flat lists, tables or code cards.
- [ ] Add a generated-phrasing regression harness for finance/peer trigger parsing (`npm run check:triggers`).
- [ ] Audit icon-only controls for accessible names and fix any gaps found.
- [ ] Add a one-click "copy conversation as markdown" action with no layout change to the top bar.
- [ ] Improve scanned-PDF page detection to avoid rendering text-light-but-valid pages as images.
- [x] Review service worker shell caching after the above changes and bump the cache name if needed.
- [x] Segment-aware Excel analysis: detect independent table regions per sheet, profile/query each, show per-table accordions, keep all regions addressable at 50+ tables.
- [x] Per-table AI protocol and multi-step deep analysis: standing prompt sequences per-table findings before cross-table synthesis; opt-in action picks up to three question-relevant tables, runs explore + verify passes per table against exact local evidence, and streams a relation-aware synthesis.
- [x] Local statistics engine: descriptive stats, histograms, Pearson correlations, percentiles and outliers per table, surfaced in the analysis panel, deep-analysis prompts and exact local queries.
- [x] Composer ticker autocomplete backed by the bundled peer index, with keyboard and pointer selection.
- [x] JSON mode and automatic stream-to-JSON fallback with provider rerouting for restrictive networks.

## Verification
- `npm run check:js` once it exists; `npm run typecheck` after every TypeScript edit.
- Inline JS is not covered by `npm run typecheck`, so syntax verification is mandatory after `index.html` edits.
- Browser checks: local Chrome headless + CDP against `npm run dev` on `http://127.0.0.1:8788` (browser-run cannot reach it).
- No commit step: this workspace is not a git repository and no commits were requested.
