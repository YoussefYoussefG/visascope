{{ config(
    materialized='table',
    partition_by={
      'field': 'snapshot_date',
      'data_type': 'date',
      'granularity': 'day'
    },
    cluster_by=['passport_iso3', 'region']
) }}

with daily as (
    select
        snapshot_date,
        upper(trim(passport_iso3)) as passport_iso3,
        trim(country_name) as country_name,
        coalesce(nullif(trim(region), ''), 'Other') as region,
        cast(mobility_score as int64) as mobility_score,
        cast(visa_free_count as int64) as visa_free_count,
        cast(visa_on_arrival_count as int64) as visa_on_arrival_count,
        cast(e_visa_count as int64) as e_visa_count,
        cast(visa_required_count as int64) as visa_required_count,
        ingested_at
    from {{ source('visascope_raw', 'raw_passport_rankings_snapshots') }}
    qualify row_number() over (
        partition by snapshot_date, upper(trim(passport_iso3))
        order by ingested_at desc
    ) = 1
),

ranked as (
    select
        *,
        dense_rank() over (
            partition by snapshot_date
            order by mobility_score desc, visa_free_count desc
        ) as rank
    from daily
),

with_deltas as (
    select
        *,
        lag(rank) over (partition by passport_iso3 order by snapshot_date) as prev_rank,
        lag(mobility_score) over (partition by passport_iso3 order by snapshot_date) as prev_mobility_score
    from ranked
)

select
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
    (prev_rank - rank) as rank_improvement,
    (mobility_score - prev_mobility_score) as mobility_delta,
    ingested_at
from with_deltas
