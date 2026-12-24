# VisaScope — Global Visa Requirements & Live Passport Ranking Platform

A modern, full-stack MVP built with **Next.js 15 (App Router, TypeScript)**, **Tailwind CSS v4**, **`react-simple-maps`**, and **Supabase (PostgreSQL)**. Select any passport to visualize visa requirements across 199 countries on an interactive world map, browse a searchable destination directory, and explore the dynamically calculated **Live Passport Ranking** leaderboard.

## Tech Stack

- **Framework:** Next.js 15 (App Router, React 19, TypeScript)
- **Styling:** Tailwind CSS v4 with Dark/Light mode support & `lucide-react` icons
- **Interactive Map:** `react-simple-maps` v5 + local `world-atlas/countries-110m.json` TopoJSON
- **Database:** Supabase (PostgreSQL) via `@supabase/supabase-js` & `@supabase/ssr`
- **Data Source:** [Passport Index Dataset](https://github.com/ilyankou/passport-index-dataset) (`passport-index-tidy-iso3.csv`)
- **Automated Sync:** Protected `/api/cron/sync` endpoint + Vercel Cron (`vercel.json`)

---

## Project Structure

```text
├── app/
│   ├── api/
│   │   ├── cron/sync/route.ts       # Protected daily sync endpoint (CRON_SECRET)
│   │   └── visa/[passport]/route.ts # JSON API for passport exploration
│   ├── ranking/page.tsx             # Live Passport Ranking leaderboard
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx                     # Interactive Visa Explorer (/)
├── components/
│   ├── DestinationDirectory.tsx     # Searchable & filterable destination table/cards
│   ├── ExplorerClient.tsx           # Client state & URL sync for Explorer
│   ├── KpiSummaryBar.tsx            # Global Rank + 4 category KPI cards
│   ├── Navbar.tsx                   # Sticky header + dark mode toggle
│   ├── PassportCombobox.tsx         # Accessible searchable passport selector
│   ├── RankingTable.tsx             # Sortable leaderboard with stacked mobility bar
│   ├── ThemeProvider.tsx
│   └── WorldMap.tsx                 # Interactive Equal Earth choropleth map + tooltip
├── lib/
│   ├── countries.ts                 # ISO3 <-> ISO2 <-> Numeric TopoJSON mapping
│   ├── supabase.ts                  # Browser, SSR, Public & Admin Supabase clients
│   ├── syncVisaData.ts              # CSV fetcher, normalizer & batched upsert service
│   ├── utils.ts                     # Category metadata, formatting, cn()
│   └── visaQueries.ts               # Supabase queries with CSV fallback preview mode
├── scripts/
│   └── seed.ts                      # One-command local database seed script
├── supabase/
│   └── schema.sql                   # Tables, indexes, RLS & live_passport_rankings view
├── types/
│   └── database.ts                  # Strict TypeScript schema & API types
├── .env.example
└── vercel.json                      # Daily Vercel Cron configuration (03:00 UTC)
```

---

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Supabase Database

1. Create a new Supabase project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in your Supabase Dashboard.
3. Copy and execute the full contents of [`supabase/schema.sql`](./supabase/schema.sql).

This creates:
- `public.countries`
- `public.visa_requirements` (with unique constraint on `(passport_iso3, destination_iso3)` and performance indexes)
- Row Level Security policies allowing public read-only `SELECT`
- `public.live_passport_rankings` SQL View using `DENSE_RANK() OVER (ORDER BY (visa_free_count + visa_on_arrival_count) DESC, visa_free_count DESC)`

### 3. Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in your credentials:

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
CRON_SECRET=your-long-random-secret
```

> **Note:** If you start the app before connecting Supabase, it automatically runs in **Preview Mode** using the live GitHub CSV dataset so you can immediately explore the UI.

### 4. Seed the Database

Populate `countries` and `visa_requirements` (~39,600 rows across 199 passports) in one command:

```bash
npm run seed
```

### 5. Run the Development Server

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) for the Visa Explorer and [http://localhost:3000/ranking](http://localhost:3000/ranking) for the Live Passport Ranking.

---

## Automated Daily Sync (Vercel Cron)

`vercel.json` is pre-configured to trigger `/api/cron/sync` once daily at **03:00 UTC**:

```json
{
  "crons": [
    {
      "path": "/api/cron/sync",
      "schedule": "0 3 * * *"
    }
  ]
}
```

When deploying to Vercel:
1. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `CRON_SECRET` to your Vercel project's **Environment Variables**.
2. Vercel automatically sends `Authorization: Bearer <CRON_SECRET>` when invoking scheduled cron routes.
3. To trigger a manual sync at any time:

```bash
curl -X POST https://your-domain.com/api/cron/sync \
  -H "Authorization: Bearer YOUR_CRON_SECRET"
```

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Next.js development server (Turbopack) |
| `npm run build` | Type-check and build production bundle |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint checks |
| `npm run seed` | Fetch Passport Index CSV and upsert into Supabase |
