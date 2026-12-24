# VisaScope — Global Visa Requirements & Live Passport Ranking Platform

A modern, full-stack platform built with **Next.js 15 (App Router, TypeScript)**, **Tailwind CSS v4**, **`react-simple-maps`**, **Supabase (PostgreSQL)**, **Firebase (Auth, Firestore & AI Logic)**, and **Google BigQuery / dbt Analytics (Data Agent Kit)**.

## Features

- **Interactive Visa Explorer (`/`)**: Equal Earth world map, searchable passport combobox, KPI filter bar, and destination directory across 199 passports and 39,601 visa pairs.
- **Dual/Multi-Passport Combiner**: Combine up to 3 passports directly on the Explorer map to see the most permissive entry rule per destination and how many extra countries are unlocked.
- **Live Passport Ranking (`/ranking`)**: Dynamically calculated leaderboard from Supabase's `live_passport_rankings` view (`DENSE_RANK()`) with search, region filters, sorting, and click-through to the map.
- **Global Mobility & Openness Analytics (`/analytics`)**: Regional mobility charts, Passport vs. Passport head-to-head comparator, Destination Openness Index (most welcoming countries), and Data Quality / BigQuery pipeline monitor.
- **Firebase Travel Hub (Auth + Firestore)**: Google & Email Sign-In, Saved Passports, and Trip Watchlist synced via Cloud Firestore (`users/{uid}`) with owner-only [`firestore.rules`](./firestore.rules) and seamless `localStorage` fallback when Firebase isn't configured yet.
- **Ask VisaScope AI (Firebase AI Logic)**: Streaming Gemini visa & travel advisor (`gemini-4-hydrogen`, configurable via `NEXT_PUBLIC_FIREBASE_AI_MODEL`) grounded in your active passport(s) and watchlist, with an instant local dataset analyzer fallback.
- **BigQuery Historical Warehouse & dbt Pipeline**: Partitioned/clustered SQL schema ([`bigquery/schema.sql`](./bigquery/schema.sql)), dbt-BigQuery staging & mart models ([`bigquery/dbt/`](./bigquery/dbt)), and non-blocking snapshot streaming from `/api/cron/sync`.

---

## Tech Stack

- **Frontend:** Next.js 15, React 19, TypeScript, Tailwind CSS v4, `lucide-react`, `react-simple-maps` v5
- **Operational DB:** Supabase (PostgreSQL) via `@supabase/supabase-js` & `@supabase/ssr`
- **Identity, Sync & AI:** Firebase Auth, Cloud Firestore (`firestore.rules`), Firebase AI Logic (`firebase/ai`), optional App Check
- **Analytics Warehouse:** Google BigQuery (`bigquery/schema.sql`), dbt-BigQuery (`bigquery/dbt/`), RS256 streaming helper (`lib/bigquerySync.ts`)
- **Data Source:** [Passport Index Dataset](https://github.com/ilyankou/passport-index-dataset) (`passport-index-tidy-iso3.csv`)

---

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Required for Supabase live data:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-or-publishable-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
CRON_SECRET=your-long-random-secret
```

### 3. Run Supabase Schema & Seed

Execute [`supabase/schema.sql`](./supabase/schema.sql) in the Supabase SQL Editor, then run:

```bash
npm run seed
```

### 4. Optional: Enable Firebase (Auth, Firestore & AI Logic)

1. Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com).
2. Enable **Authentication** (Google & Email/Password), **Cloud Firestore**, and **AI Logic (Gemini Developer API)**.
3. Add your production domain (and `localhost`) under **Authentication → Settings → Authorized domains**.
4. Deploy the owner-only security rules:
   ```bash
   npx firebase-tools deploy --only firestore:rules
   ```
5. Add the `NEXT_PUBLIC_FIREBASE_*` variables from `.env.example` to `.env.local` and Vercel.
6. *(Recommended for production)* Enable **Firebase App Check** (reCAPTCHA Enterprise) and set `NEXT_PUBLIC_FIREBASE_RECAPTCHA_SITE_KEY`.

### 5. Optional: Enable BigQuery Historical Warehouse & dbt

1. Execute [`bigquery/schema.sql`](./bigquery/schema.sql) in the BigQuery Console.
2. Add `BIGQUERY_PROJECT_ID`, `BIGQUERY_DATASET`, and single-line `GOOGLE_APPLICATION_CREDENTIALS_JSON` to Vercel Environment Variables.
3. Every daily run of `/api/cron/sync` will automatically stream a ranking snapshot into `raw_passport_rankings_snapshots`.
4. To run dbt transformations locally:
   ```bash
   cd bigquery/dbt
   cp profiles.example.yml profiles.yml
   dbt compile && dbt test
   ```

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Next.js dev server (Turbopack) |
| `npm run build` | Type-check and build production bundle |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint checks |
| `npm run seed` | Fetch Passport Index CSV and upsert into Supabase |
