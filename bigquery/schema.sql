-- =============================================================================
-- VisaScope — Google BigQuery Historical Analytics Warehouse
-- Partitioned & Clustered Tables + Analytical Views
-- Replace `visascope_analytics` with your BIGQUERY_DATASET if different.
-- =============================================================================

CREATE SCHEMA IF NOT EXISTS `visascope_analytics`
OPTIONS (
  location = 'EU',
  description = 'Historical passport rankings and visa requirement snapshots for VisaScope'
);

-- 1. Daily Passport Rankings Snapshots (fed by /api/cron/sync)
CREATE TABLE IF NOT EXISTS `visascope_analytics.raw_passport_rankings_snapshots` (
  snapshot_date DATE NOT NULL,
  passport_iso3 STRING NOT NULL,
  iso2 STRING,
  country_name STRING NOT NULL,
  region STRING NOT NULL,
  rank INT64 NOT NULL,
  mobility_score INT64 NOT NULL,
  visa_free_count INT64 NOT NULL,
  visa_on_arrival_count INT64 NOT NULL,
  e_visa_count INT64 NOT NULL,
  visa_required_count INT64 NOT NULL,
  ingested_at TIMESTAMP NOT NULL
)
PARTITION BY snapshot_date
CLUSTER BY passport_iso3, region
OPTIONS (
  description = 'Daily snapshot of global passport rankings synced from Supabase'
);

-- 2. Daily Pairwise Visa Requirements Snapshots
CREATE TABLE IF NOT EXISTS `visascope_analytics.raw_visa_requirements_snapshots` (
  snapshot_date DATE NOT NULL,
  passport_iso3 STRING NOT NULL,
  destination_iso3 STRING NOT NULL,
  requirement STRING NOT NULL,
  category STRING NOT NULL,
  days INT64,
  ingested_at TIMESTAMP NOT NULL
)
PARTITION BY snapshot_date
CLUSTER BY passport_iso3, destination_iso3, category
OPTIONS (
  description = 'Daily snapshot of 199x199 pairwise visa rules for historical auditing'
);

-- 3. Analytical View: Passport Rank Trends & Day-over-Day Deltas
CREATE OR REPLACE VIEW `visascope_analytics.v_passport_rank_trends` AS
WITH ordered AS (
  SELECT
    snapshot_date,
    passport_iso3,
    country_name,
    region,
    rank,
    mobility_score,
    visa_free_count,
    visa_on_arrival_count,
    e_visa_count,
    visa_required_count,
    LAG(rank) OVER (PARTITION BY passport_iso3 ORDER BY snapshot_date) AS prev_rank,
    LAG(mobility_score) OVER (PARTITION BY passport_iso3 ORDER BY snapshot_date) AS prev_mobility_score
  FROM `visascope_analytics.raw_passport_rankings_snapshots`
)
SELECT
  snapshot_date,
  passport_iso3,
  country_name,
  region,
  rank,
  mobility_score,
  visa_free_count,
  visa_on_arrival_count,
  e_visa_count,
  visa_required_count,
  (prev_rank - rank) AS rank_improvement,
  (mobility_score - prev_mobility_score) AS mobility_delta
FROM ordered;

-- 4. Analytical View: Daily Regional Mobility Averages
CREATE OR REPLACE VIEW `visascope_analytics.v_regional_mobility_daily` AS
SELECT
  snapshot_date,
  region,
  COUNT(*) AS passport_count,
  ROUND(AVG(mobility_score), 2) AS avg_mobility_score,
  ROUND(AVG(visa_free_count), 2) AS avg_visa_free,
  ROUND(AVG(visa_on_arrival_count), 2) AS avg_visa_on_arrival,
  ROUND(AVG(e_visa_count), 2) AS avg_e_visa,
  ROUND(AVG(visa_required_count), 2) AS avg_visa_required
FROM `visascope_analytics.raw_passport_rankings_snapshots`
GROUP BY snapshot_date, region;

-- 5. Analytical View: Latest Destination Openness Index
CREATE OR REPLACE VIEW `visascope_analytics.v_destination_openness_index` AS
WITH latest_date AS (
  SELECT MAX(snapshot_date) AS max_date
  FROM `visascope_analytics.raw_visa_requirements_snapshots`
)
SELECT
  r.destination_iso3,
  COUNTIF(r.category = 'visa_free') AS visa_free_inbound,
  COUNTIF(r.category = 'visa_on_arrival') AS visa_on_arrival_inbound,
  COUNTIF(r.category = 'e_visa') AS e_visa_inbound,
  COUNTIF(r.category = 'visa_required') AS visa_required_inbound,
  COUNTIF(r.category IN ('visa_free', 'visa_on_arrival')) AS welcoming_score
FROM `visascope_analytics.raw_visa_requirements_snapshots` r
INNER JOIN latest_date l ON r.snapshot_date = l.max_date
WHERE r.category <> 'own_country'
GROUP BY r.destination_iso3
ORDER BY welcoming_score DESC, visa_free_inbound DESC;
