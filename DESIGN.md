---
name: Zeta — Vision Chat
description: A ChatGPT-style dark workspace for image-first conversations
colors:
  primary: "#2f6fff"
  primary-hover: "#3b7bff"
  primary-aa: "#2a62ec"
  primary-aa-hover: "#2455d8"
  link: "#4b8bff"
  link-soft: "#74a4ff"
  neutral-bg: "#0a0a0a"
  surface: "#2f2f2f"
  surface-soft: "#1f1f1f"
  line: "#1f1f1f"
  line-strong: "#3a3a3a"
  text: "#ececec"
  muted: "#a0a0a0"
  faint: "#8f8f8f"
  danger: "#f87171"
  success: "#4ade80"
typography:
  body:
    fontFamily: "ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, Helvetica, Arial, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.55
  title:
    fontFamily: "ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, Helvetica, Arial, sans-serif"
    fontSize: "14px"
    fontWeight: 500
  label:
    fontFamily: "ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, Helvetica, Arial, sans-serif"
    fontSize: "12px"
    fontWeight: 400
  code:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
    fontSize: "12.5px"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  sm: "6px"
  md: "10px"
  lg: "18px"
  xl: "20px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "14px"
  lg: "20px"
  xl: "30px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "#ffffff"
    rounded: "{rounded.pill}"
    padding: "6px"
  composer:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.xl}"
    padding: "8px 10px"
  code-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
    padding: "14px 16px 16px"
  nav-item:
    backgroundColor: "transparent"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: "7px 10px"
---

# Design System: Zeta — Vision Chat

## Overview

**Creative North Star: "The Familiar Desk"**

A working chat surface built from the vocabulary people already know: a narrow left rail of grouped conversations, a quiet top bar, a centered reading column, and a single pill-shaped composer. The user-pinned reference is the category standard, executed at full fidelity — this is not a reinterpretation with a different palette.

Everything is near-black or neutral grey. Blue appears only for links, the primary action, the voice button and selected text. Structure is conveyed by tonal steps (#0a0a0a ground, #1f1f1f hover, #2f2f2f surfaces), 1px hairlines, and generous left alignment. The product name stays Zeta; no ChatGPT brand marks are copied.

**Key Characteristics:**
- 260px sidebar with New chat, Recents, and an account row.
- 48px top bar: conversation title with chevron on the left, utility actions on the right.
- 768px centered thread; assistant answers are unboxed prose; user turns are grey bubbles.
- Code lives in a grey card with a `</> language` header and copy control.
- Composer is one rounded #2f2f2f pill with plus, input, Think, mic and blue voice/send button.

## Colors

Near-black ground, three neutral surface steps, one blue action color.

### Primary
- **Action Blue** (#2f6fff): voice/send button and icon-only controls; hover #3b7bff.
- **Accessible Action Blue** (#2a62ec): the same blue one step darker for text-bearing primary controls (Save, avatar, OCR badge) so white 12–13px text clears WCAG AA (5.18:1); hover #2455d8. The icon-only send button keeps the pinned action blue because its glyph is a non-text UI component.
- **Link Blue** (#4b8bff): utility actions and links; soft #74a4ff on hover.

### Neutral
- **Ground** (#0a0a0a): app and sidebar.
- **Surface** (#2f2f2f): user bubbles, code cards, composer, active nav row.
- **Surface Soft** (#1f1f1f): hover rows, Think pill, modal wells, hairlines.
- **Primary Ink** (#ececec): body copy.
- **Secondary Ink** (#a0a0a0): icons and hints.
- **Quiet Ink** (#8f8f8f): section labels and placeholders.

**The Grey-First Rule.** Blue marks action and navigation only; content surfaces are grey.

## Typography

**Font:** ui-sans-serif system stack (Segoe UI / Helvetica / Arial fallbacks). Code: ui-monospace stack.

**Character:** Familiar product UI. No display face, no tracked uppercase eyebrows, no decorative serif. Weight and spacing do the hierarchy work.

### Hierarchy
- **Title** (500, 14px): top-bar conversation name.
- **Body** (400, 15px, 1.55–1.65): conversation text; assistant prose keeps a readable measure.
- **Label** (400, 12px): sidebar section headings, code header, hints.
- **Code** (400, 12.5px, 1.5): fenced code inside cards.

**The No-Micro-Type Rule.** Nothing meaningful is under 12px.

## Layout

Desktop grid: 260px sidebar + flexible main. Sidebar head (search/collapse), New chat, Recents (scroll), pinned account row. Main: 48px top bar, scrollable thread, composer footer.

Thread: 768px max width, 30px top padding, 34px between turns. Composer uses the same max width, 20px side padding, 20px bottom padding. At ≤860px the sidebar becomes an overlay drawer and the hamburger appears; at ≤520px the Think label collapses to its icon.

Rhythm: 4–8px inside controls, 14px within groups, 20–30px between regions.

## Elevation & Depth

No decorative shadows. Depth is tonal layering: ground → soft surface → surface. The only ring-like effects are focus rings and the 1px outline on the composer when active or dragging a file.

## Shapes

Rounded rectangles: 8px nav rows, 10px controls, 18px code cards, 20px composer and modals, pills for chips and the account plan badge. Hairline borders in #1f1f1f / #3a3a3a. The recurring silhouette is the full-width composer pill.

## Components

### Sidebar navigation
- **Rows:** 17px outline icons + 13.5px label, 7px 10px padding, hover #1f1f1f.
- **Sections:** 12px muted labels with 18px top padding.
- **Recents:** single-line titles; active row uses #2f2f2f; delete arms to a "Delete?" confirmation.

### Top bar
- **Title:** 14px button with chevron; click renames the conversation.
- **Actions:** none — the top bar holds only the title and the hidden model chip.

### Assistant turn
- **Body:** unboxed prose, 15px, bold headings, hairline tables, inline KaTeX math.
- **Actions:** six 30px icon buttons (copy, good, bad, read aloud, copy, more) shown under completed answers; truncated answers add a blue `Continue →` button.

### Code card
- **Shape:** #2f2f2f, 18px radius, `</> language` header with copy button, 12.5px monospace body, internally scrollable.

### Composer
- **Shape:** #2f2f2f pill, 20px radius, 8px padding.
- **Controls:** outlined plus, auto-growing textarea, Think pill (toggle), mic, blue 32px voice/send circle.
- **States:** focus/drag adds a subtle border; streaming swaps the waveform for a stop square.
- **Attachments:** pending images show as 68px thumbs; PDFs/spreadsheets show as #1f1f1f name chips with the document icon and a remove control. An active Excel-mode workbook shows as a blue-tinted chip (`Excel mode · full-chat context`) with a × that exits Excel mode for that conversation only.
- **Analyst panel:** a collapsed `#1f1f1f` details panel under file messages summarizing sheet profiles, PDF document stats/headings/full text, issues, correlations and exact query results; blue summary label, 320px scrollable body.
- **PDF pages:** only scanned pages without a text layer are rendered, as a compact 4-column grid of 62×82px portrait tiles inside the message bubble; text PDFs attach no images.
- **Finance card:** header with name, ticker, exchange, sector and live price/change; 12-stat grid (market cap, P/E, EPS, dividend yield, beta, 52w range, revenue, gross profit, operating/free cash flow, margins); optional statement table with periods as columns; optional company description. Blue is reused only for the price change and links. Section headings use plain labels (`Balance sheet · annual`).
- **Finance triggering:** a local heuristic decides whether a message names a company plus a financial topic (statement words, quote/profile questions, finance verbs) before the request is sent, so the card appears in the same turn. Comparison requests (`reliance vs bpcl income statement`, `compare tcs and infosys financials`) detect two or more distinct companies from the entity runs and fetch each company's data in parallel; both cards render and both tables are shared with the model. A side-by-side comparison block is computed locally from the loaded statements (price, market cap, P/E, margins, revenue and net-income YoY, FCF) and prepended as a markdown table plus takeaways (size ratio, cheaper P/E, margin and growth leader, currency-mismatch warning); each company's statement tables follow. When a comparison loads 2+ companies and the user did not also ask for peers, each company's peer group is fetched in parallel and attached as peer context. Statement detection covers synonyms and hyphen forms (`balance-sheet`, `cash-flow`, `statement of financial position`, `fundamentals`, `quarterly results`, `net assets`, bare `profit`/`sales`), in balance → cash-flow → income → financials order so `financial position` reads as a balance sheet. Entities come from `of/for/about` phrases, explicit tickers, or one contiguous name run; weak keywords never hijack definition questions (`what does EBIT mean`), `pull request` never reads as `pull up`, and uppercase `IS` counts as the income statement only outside prose (`WHERE IS ...`). Common typos are tolerated (`quaterly` = quarterly, kept out of company names), `all 3 statements` reads as financials, and a bare period word plus a company (`quarterly INOXWIND.NS`) fetches all three statements quarterly. Validated against 10,000 generated phrasings (9,200 requests across 89 templates × 79 statement phrases × 103 companies, plus 800 non-finance sentences in plain/Title/CAPS/prefixed forms): 10,000 detected correctly, 0 false positives. Company names are resolved server-side by Yahoo search with a relevance score; generic words (`weather`, `team`, `portfolio`) and file names never resolve. On a failed or unmatched lookup the model receives an explicit note rather than answering blind, and a toast reports the error only when a statement was explicitly requested.
- **Peer analysis:** a separate trigger recognizes peer questions (`peer analysis of X`, `competitors of X`, `benchmark against peers of X`, `similar companies to X`) and looks the company up directly in the bundled peer dataset `peers.json.gz` — 56,971 tickers converted from `ticker_full_dataset_v2.xlsx` (sector, sub-industry, market cap, 3 peers with market cap and match basis, 3 global benchmark peers, main business lines, key risks). Two-company peer questions (`peer analysis of X and Y`, `compare peers of X with Y`) fetch a peer group for each company and attach both. Each peer is enriched with a live Yahoo quote (P/E, net margin, market cap) when available. Analytics are computed locally: the company's rank by market cap within its peer group, size vs median and largest peer, share of group cap, and who it is larger than; pairwise cross-analysis for multi-company questions (sector and sub-industry match, peer-list intersection and shared peers, size ratio, business-line overlap). A live Yahoo quote for the main company is optional enrichment only; if it fails or the ticker does not resolve, the dataset lookup still runs from the trigger's ticker/query/name so the peer card appears anyway. Lookup falls back through the trigger's ticker, query and aliases, then an exact/substring name match against the dataset, preferring primary listings (`.NS`, bare) over foreign secondaries. A peer card renders in the chat (with rank stats and live P/E / margin columns) and a markdown table is attached for the model; dataset misses fail silently with no toast. Only Yahoo-compatible listing venues are included — German regional exchanges (`.F`/`.DU`/`.SG`/`.HA`/`.HM`/`.MU`) and pink sheets are excluded because their ticker formats do not resolve on Yahoo and duplicate primary listings.
- **Message hygiene:** the system prompt opens and closes with standing data rules: use the context already in the message silently and open every answer with its substance; never inventory the input or state what is missing (no "no image was attached", no asking a user to upload a company whose table is already present); ignore image-reading instructions entirely when no image is present; never claim there is no internet access or no live data while a table or lookup note is in the message; a failed lookup is stated as a failed lookup with an offer to retry; comparisons use every company table in the message.

### Rename dialog
- **Shape:** #171717 panel, 16px radius, 420px max width, title + focused input + Cancel/Save.
- **Behavior:** Enter saves, Escape or backdrop cancels; replaces the native browser prompt.

### Settings modal
- **Shape:** #171717 panel, 20px radius, grey fields, segmented provider control, blue Save.

## Do's and Don'ts

### Do:
- **Do** keep the composer as the only large rounded surface at the bottom.
- **Do** use tonal steps before adding borders.
- **Do** keep blue for actions, links and focus only.

### Don't:
- **Don't** add gradient text, decorative glows, or kicker labels.
- **Don't** rebrand the product as ChatGPT or copy its logo/mark.
- **Don't** shrink meaningful text below 12px.
