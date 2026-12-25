<div align="center">

<a href="https://visascope.vercel.app">
  <img src="./docs/banner.svg" alt="VisaScope — Global Visa Requirements & Live Passport Ranking" width="100%" />
</a>

<br /><br />

[![Live Demo](https://img.shields.io/badge/LIVE_DEMO-visascope.vercel.app-10B981?style=flat-square&logo=vercel&logoColor=white)](https://visascope.vercel.app)
[![Next.js 15](https://img.shields.io/badge/Next.js-15-0F172A?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-38BDF8?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com)
[![Languages](https://img.shields.io/badge/Languages-5_%C2%B7_RTL-6366F1?style=flat-square)](https://visascope.vercel.app)
[![Buy Me a Coffee](https://img.shields.io/badge/Support-Buy_Me_a_Coffee-5F7FFF?style=flat-square&logo=buymeacoffee&logoColor=white)](https://buymeacoffee.com/focuswithyoussef)

<p align="center">
  <a href="https://visascope.vercel.app"><strong>Live Demo</strong></a> ·
  <a href="#-product-highlights"><strong>Highlights</strong></a> ·
  <a href="#-design-philosophy--ui-craft"><strong>Design Craft</strong></a> ·
  <a href="#-system-architecture"><strong>Architecture</strong></a> ·
  <a href="#-application-surface"><strong>Routes</strong></a> ·
  <a href="#-local-setup"><strong>Quick Start</strong></a>
</p>

</div>

---

## ✨ Product Highlights

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🌍 2D Equal Earth Map &amp; 60 FPS 3D Globe</h3>
      <p>Switch seamlessly between a distortion-aware <strong>Equal Earth 2D map</strong> and a silky-smooth interactive <strong>3D orthographic globe</strong>. Includes <strong>Antarctica (<code>ATA</code>)</strong> with Antarctic Treaty permit metadata and a playful <strong>"Visit Me"</strong> shuffle animation that spins and lands on a random destination.</p>
    </td>
    <td width="50%" valign="top">
      <h3>🛂 Multi-Passport Combiner</h3>
      <p>Combine up to <strong>3 passports</strong> directly inside the Explorer to compute the most permissive entry rule for every destination, see which passport unlocks each border, and measure your exact combined mobility gain.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>📍 Geo-Intelligence &amp; U.S. State Capitals</h3>
      <p>Inspect land area (<code>km²</code> / <code>mi²</code>), global area rank, subregion, and capital city side-by-side on hover or selection. Selecting the United States reveals a dedicated, filterable panel covering <strong>all 50 U.S. state capitals</strong> by region.</p>
    </td>
    <td width="50%" valign="top">
      <h3>🌐 5-Language i18n &amp; Automatic RTL</h3>
      <p>Full native localization across <strong>English</strong>, <strong>简体中文</strong>, <strong>हिन्दी</strong>, <strong>Español</strong>, and <strong>العربية</strong> — complete with automatic <code>dir="rtl"</code> mirroring, localized country names via <code>Intl.DisplayNames</code>, and native-script search (e.g. <code>مصر</code>, <code>埃及</code>, <code>मिस्र</code>, <code>Egipto</code>).</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>📊 Live Rankings &amp; Mobility Analytics</h3>
      <p>Explore a dynamically calculated leaderboard powered by Supabase's <code>live_passport_rankings</code> SQL view (<code>DENSE_RANK()</code>), head-to-head passport comparisons, regional mobility charts, Destination Openness Index, and pipeline health insights.</p>
    </td>
    <td width="50%" valign="top">
      <h3>✨ AI Advisor, Local Travel Hub &amp; Support</h3>
      <p>Query <strong>Ask VisaScope AI</strong> (streaming Gemini via Firebase AI Logic with an instant local dataset fallback), keep Saved Passports and Trip Watchlist private in zero-friction <strong><code>localStorage</code></strong> with no sign-up walls, and support development via the built-in <strong>Buy Me a Coffee</strong> floating widget.</p>
    </td>
  </tr>
</table>

---

## 🎨 Design Philosophy & UI Craft

<p align="center">
  <img src="./docs/design-tokens.svg" alt="VisaScope Design System — Semantic Color & Typography Tokens" width="100%" />
</p>

1. **Semantic Color & Typographic Precision**
   Visa access tiers use distinct hue and luminance bands so the map stays scannable at a glance in both light and dark modes, while Antarctica sits cleanly in icy glacial sky-blue (`#BAE6FD`) to communicate its unique treaty status. Display and UI copy pair **Inter** (`text-wrap: balance` / `pretty`) with **JetBrains Mono** using `tabular-nums` so rankings, KPIs, and areas never jitter during interaction.

2. **Cartographic Honesty & 60 FPS Spatial Rendering**
   In 2D, the **Equal Earth projection** preserves relative landmass proportions instead of inflating high-latitude regions like Web Mercator. In 3D, smooth performance even on older hardware comes from **batched category fills**, a **single-pass TopoJSON `mesh()` border stroke**, **offscreen cached `512×512` halo and lighting layers**, **bounding-box pre-filtering** (antimeridian-safe), **`rAF`-throttled hover detection**, a **capped `1.5` DPR**, and **adaptive geometric precision**.

3. **Inclusive Modern Web Primitives**
   Theme (`light-dark()`) and locale (`lang` / `dir`) resolve in a tiny **zero-FOUC pre-paint script** before first render. All directional spacing and drawer transitions use **logical CSS properties** (`inset-inline-start`, `margin-inline-start`, `start`/`end`) for true Arabic RTL parity, alongside native `<dialog>` top-layer drawers with `@starting-style` transitions, `content-visibility: auto` on below-the-fold sections, keyboard skip links, and full `prefers-reduced-motion` support.

---

## 🏗 System Architecture

```mermaid
flowchart LR
    CSV["Passport Index CSV<br/>(GitHub Dataset)"] --> CRON["Daily Vercel Cron<br/>03:00 UTC · /api/cron/sync"]
    CRON --> SB[("Supabase PostgreSQL<br/>countries · visa_requirements<br/>live_passport_rankings")]
    CRON -. "Optional snapshot stream" .-> BQ[("BigQuery Warehouse<br/>+ dbt-BigQuery marts")]
    SB --> APP["Next.js 15 App Router<br/>2D Map · 3D Globe · Rankings · Analytics"]
    AI["Optional Firebase AI Logic<br/>(Gemini + local fallback)"] -. "Grounded Q&A" .-> APP
    LS["Browser localStorage<br/>Locale · Theme · Travel Hub"] <--> APP
```

---

## 🧭 Application Surface

| Route | Kind | Purpose |
| :--- | :--- | :--- |
| `/` | Dynamic | Interactive Visa Explorer — 2D map, 3D globe, multi-passport combiner, KPIs, destination directory, U.S. state capitals & AI advisor |
| `/ranking` | ISR (`1h`) | Global Passport Leaderboard computed from `live_passport_rankings` with search, region filters & sorting |
| `/analytics` | ISR (`1h`) | Regional mobility charts, head-to-head passport comparator, Destination Openness Index & data quality monitor |
| `/api/cron/sync` | API (`CRON_SECRET`) | Daily automated CSV ingestion, normalization, Supabase upsert & optional BigQuery snapshot streaming |
| `/api/visa/[passport]` | API | Server endpoint returning normalized visa requirements for any ISO3 passport code |
| `/api/analytics` | API | Aggregated regional mobility and destination openness metrics |
| `/api/visitors` | API | Lightweight site visitor counter endpoint |

---

<details>
<summary><strong>📁 Project Structure</strong></summary>

```text
visascope/
├── app/
│   ├── analytics/page.tsx         # Global mobility & openness analytics route
│   ├── api/
│   │   ├── analytics/route.ts     # Aggregated analytics endpoint
│   │   ├── cron/sync/route.ts     # Daily CRON_SECRET-protected data sync
│   │   ├── visa/[passport]/       # Per-passport visa requirements API
│   │   └── visitors/route.ts      # Visitor counter API
│   ├── ranking/page.tsx           # Live passport rankings leaderboard route
│   ├── globals.css                # Tailwind v4 tokens, RTL rules, dialog & motion CSS
│   ├── layout.tsx                 # Zero-FOUC boot script, providers & global widgets
│   └── page.tsx                   # Main Interactive Visa Explorer
├── components/
│   ├── AiVisaAdvisor.tsx          # Streaming Gemini advisor + local dataset fallback
│   ├── AnalyticsDashboard.tsx     # Charts, comparator & openness analytics UI
│   ├── BuyMeACoffeeWidget.tsx     # Embedded official BMC floating widget
│   ├── DestinationDirectory.tsx   # Searchable, filterable destination table/grid
│   ├── ExplorerClient.tsx         # Explorer orchestration & multi-passport state
│   ├── Globe3D.tsx                # Optimized 60 FPS canvas 3D globe + shuffle
│   ├── KpiSummaryBar.tsx          # Interactive stat cards & rank summary
│   ├── LocaleProvider.tsx         # 5-language state, localStorage & RTL sync
│   ├── Navbar.tsx                 # Navigation, language switcher & theme toggle
│   ├── PassportCombobox.tsx       # Native-script searchable passport picker
│   ├── RankingTable.tsx           # Sortable, filterable leaderboard table
│   ├── SiteFooter.tsx             # Localized footer
│   ├── SponsorPopup.tsx           # Dismissible delayed support prompt
│   ├── ThemeProvider.tsx          # light-dark() theme override controller
│   ├── TravelHubDrawer.tsx        # Zero-friction localStorage passports & watchlist
│   ├── UsStateCapitalsPanel.tsx   # All 50 U.S. state capitals grouped by region
│   ├── VisitorCounter.tsx         # Live visitor count badge
│   └── WorldMap.tsx               # Equal Earth 2D map, Antarctica & view toggle
├── lib/
│   ├── analyticsQueries.ts        # Analytics aggregation queries
│   ├── bigquerySync.ts            # Optional RS256 BigQuery snapshot streamer
│   ├── countries.ts               # Country metadata, area, capitals & localized search
│   ├── firebase.ts / firebaseAi.ts# Optional Firebase AI Logic client & fallback
│   ├── i18n.ts                    # Translations for en, zh, hi, es, ar + formatters
│   ├── passportCombiner.ts        # Multi-passport best-rule resolver (up to 3)
│   ├── supabase.ts                # Supabase client & server helpers
│   ├── syncVisaData.ts            # CSV parser, normalizer & batched upsert engine
│   ├── usStates.ts                # Dataset for all 50 U.S. states & capitals
│   ├── utils.ts                   # Semantic category tokens & helpers
│   ├── visaQueries.ts             # Supabase query helpers
│   └── worldGeo.ts                # TopoJSON polygon lookup utilities
├── bigquery/                      # Partitioned warehouse SQL & dbt-BigQuery models
├── docs/                          # Custom README SVG visuals (banner & design tokens)
├── scripts/seed.ts                # One-command CLI database seeder
├── supabase/schema.sql            # Tables, indexes, constraints & ranking SQL view
└── vercel.json                    # Daily cron schedule (0 3 * * *)
```

</details>

<details id="-local-setup">
<summary><strong>⚡ Local Setup &amp; Environment Variables</strong></summary>

### 1. Install dependencies & configure environment

```bash
npm install
cp .env.example .env.local
```

### 2. Core Supabase variables (required for live database)

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-or-publishable-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
CRON_SECRET=your-long-random-secret
```

### 3. Initialize schema & seed data

Execute [`supabase/schema.sql`](./supabase/schema.sql) in your Supabase SQL Editor, then populate all countries and visa pairs:

```bash
npm run seed
```

### 4. Optional enhancements

- **Firebase AI Logic (Gemini advisor):** Set the `NEXT_PUBLIC_FIREBASE_*` keys in `.env.local` (and `NEXT_PUBLIC_FIREBASE_AI_MODEL`, defaulting to `gemini-4-hydrogen`). Without them, the advisor runs seamlessly on its built-in local dataset engine.
- **BigQuery Historical Warehouse & dbt:** Execute [`bigquery/schema.sql`](./bigquery/schema.sql), set `BIGQUERY_PROJECT_ID`, `BIGQUERY_DATASET`, and `GOOGLE_APPLICATION_CREDENTIALS_JSON`, and `/api/cron/sync` will stream daily ranking snapshots automatically. Run dbt locally with `cd bigquery/dbt && cp profiles.example.yml profiles.yml && dbt compile && dbt test`.

</details>

<details>
<summary><strong>🛠️ Available Scripts</strong></summary>

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Next.js development server with Turbopack |
| `npm run build` | Type-check and build the production bundle |
| `npm run start` | Serve the compiled production build locally |
| `npm run lint` | Run ESLint checks across the codebase |
| `npm run seed` | Fetch the latest Passport Index CSV and upsert into Supabase |

</details>

---

<div align="center">

Data sourced from the open-source [Passport Index Dataset](https://github.com/ilyankou/passport-index-dataset) · Designed &amp; built with care.

**[Launch VisaScope ↗](https://visascope.vercel.app)** &nbsp;·&nbsp; **[Support on Buy Me a Coffee ☕](https://buymeacoffee.com/focuswithyoussef)**

</div>
