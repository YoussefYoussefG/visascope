-- =============================================================================
-- Global Visa Requirements & Live Passport Ranking Platform
-- Supabase PostgreSQL Schema
-- =============================================================================

-- 1. Countries Table
CREATE TABLE IF NOT EXISTS public.countries (
  iso3 TEXT PRIMARY KEY,
  iso2 TEXT,
  name TEXT NOT NULL,
  region TEXT
);

COMMENT ON TABLE public.countries IS 'ISO 3166-1 country directory used for passports and destinations.';

-- 2. Visa Requirements Table
CREATE TABLE IF NOT EXISTS public.visa_requirements (
  id BIGSERIAL PRIMARY KEY,
  passport_iso3 TEXT NOT NULL REFERENCES public.countries (iso3) ON DELETE CASCADE,
  destination_iso3 TEXT NOT NULL REFERENCES public.countries (iso3) ON DELETE CASCADE,
  requirement TEXT NOT NULL,
  category TEXT NOT NULL CHECK (
    category IN (
      'visa_free',
      'visa_on_arrival',
      'e_visa',
      'visa_required',
      'own_country'
    )
  ),
  days INTEGER,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT visa_requirements_passport_destination_unique UNIQUE (passport_iso3, destination_iso3)
);

COMMENT ON TABLE public.visa_requirements IS 'Pairwise visa requirements from passport_iso3 to destination_iso3.';

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_visa_requirements_passport_iso3
  ON public.visa_requirements (passport_iso3);

CREATE INDEX IF NOT EXISTS idx_visa_requirements_destination_iso3
  ON public.visa_requirements (destination_iso3);

CREATE INDEX IF NOT EXISTS idx_visa_requirements_category
  ON public.visa_requirements (category);

CREATE INDEX IF NOT EXISTS idx_visa_requirements_passport_category
  ON public.visa_requirements (passport_iso3, category);

-- 3. Row Level Security (RLS)
ALTER TABLE public.countries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visa_requirements ENABLE ROW LEVEL SECURITY;

-- Public read-only access for anonymous and authenticated users.
-- Writes are performed exclusively via SUPABASE_SERVICE_ROLE_KEY (bypasses RLS).
DROP POLICY IF EXISTS "Allow public read access on countries" ON public.countries;
CREATE POLICY "Allow public read access on countries"
  ON public.countries
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Allow public read access on visa_requirements" ON public.visa_requirements;
CREATE POLICY "Allow public read access on visa_requirements"
  ON public.visa_requirements
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- 4. Live Passport Rankings SQL View
CREATE OR REPLACE VIEW public.live_passport_rankings
WITH (security_invoker = true) AS
WITH aggregated AS (
  SELECT
    vr.passport_iso3,
    c.iso2,
    c.name AS country_name,
    c.region,
    COUNT(*) FILTER (WHERE vr.category = 'visa_free')::INTEGER AS visa_free_count,
    COUNT(*) FILTER (WHERE vr.category = 'visa_on_arrival')::INTEGER AS visa_on_arrival_count,
    COUNT(*) FILTER (WHERE vr.category = 'e_visa')::INTEGER AS e_visa_count,
    COUNT(*) FILTER (WHERE vr.category = 'visa_required')::INTEGER AS visa_required_count,
    MAX(vr.updated_at) AS last_updated
  FROM public.visa_requirements vr
  INNER JOIN public.countries c
    ON c.iso3 = vr.passport_iso3
  GROUP BY
    vr.passport_iso3,
    c.iso2,
    c.name,
    c.region
)
SELECT
  DENSE_RANK() OVER (
    ORDER BY (visa_free_count + visa_on_arrival_count) DESC, visa_free_count DESC
  )::INTEGER AS rank,
  passport_iso3,
  iso2,
  country_name,
  region,
  visa_free_count,
  visa_on_arrival_count,
  e_visa_count,
  visa_required_count,
  (visa_free_count + visa_on_arrival_count)::INTEGER AS mobility_score,
  last_updated
FROM aggregated
ORDER BY
  rank ASC,
  country_name ASC;

GRANT SELECT ON public.live_passport_rankings TO anon, authenticated;

-- 5. User Travel Hub (Per-User Saved Passports & Watchlist)
CREATE TABLE IF NOT EXISTS public.user_travel_hub (
  user_id UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  saved_passports TEXT[] NOT NULL DEFAULT '{}'::TEXT[]
    CHECK (cardinality(saved_passports) <= 5),
  watchlist TEXT[] NOT NULL DEFAULT '{}'::TEXT[]
    CHECK (cardinality(watchlist) <= 200),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.user_travel_hub IS 'Per-user synced saved passports and destination watchlist for VisaScope.';

ALTER TABLE public.user_travel_hub ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own travel hub" ON public.user_travel_hub;
CREATE POLICY "Users can view own travel hub"
  ON public.user_travel_hub FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can insert own travel hub" ON public.user_travel_hub;
CREATE POLICY "Users can insert own travel hub"
  ON public.user_travel_hub FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update own travel hub" ON public.user_travel_hub;
CREATE POLICY "Users can update own travel hub"
  ON public.user_travel_hub FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete own travel hub" ON public.user_travel_hub;
CREATE POLICY "Users can delete own travel hub"
  ON public.user_travel_hub FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- 6. Site Metrics & Atomic Visitor Counter
CREATE TABLE IF NOT EXISTS public.site_metrics (
  key TEXT PRIMARY KEY,
  count BIGINT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.site_metrics IS 'Global site counters (e.g., total_visitors) updated via atomic RPC.';

INSERT INTO public.site_metrics (key, count)
VALUES ('total_visitors', 0)
ON CONFLICT (key) DO NOTHING;

ALTER TABLE public.site_metrics ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read access on site_metrics" ON public.site_metrics;
CREATE POLICY "Allow public read access on site_metrics"
  ON public.site_metrics FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE OR REPLACE FUNCTION public.increment_site_visitors()
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  new_count BIGINT;
BEGIN
  INSERT INTO public.site_metrics (key, count, updated_at)
  VALUES ('total_visitors', 1, now())
  ON CONFLICT (key) DO UPDATE
  SET count = public.site_metrics.count + 1,
      updated_at = now()
  RETURNING count INTO new_count;

  RETURN new_count;
END;
$$;

GRANT EXECUTE ON FUNCTION public.increment_site_visitors() TO anon, authenticated;
